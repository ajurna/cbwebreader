import re
from collections.abc import Iterable
from pathlib import Path

from django.conf import settings
from django.contrib.auth.base_user import AbstractBaseUser
from django.db.models import (
    BooleanField,
    Case,
    Count,
    ExpressionWrapper,
    F,
    IntegerField,
    OuterRef,
    PositiveSmallIntegerField,
    Q,
    QuerySet,
    Subquery,
    Value,
    When,
)
from django.db.models.functions import Coalesce
from django.utils import timezone

from comic import models
from comic.archives import get_archive_files, read_metadata
from comic.errors import NotCompatibleArchive


def reconcile(directory: models.Directory | None = None) -> None:
    """Bring the database in line with the filesystem for one directory.

    This is the only place the scan writes, so it runs from the scan task and the
    management command - never from a browse request.
    """
    dir_path = Path(settings.COMIC_BOOK_VOLUME, directory.path) if directory else settings.COMIC_BOOK_VOLUME

    clean_directories(models.Directory.objects.filter(parent=directory), dir_path, directory)
    clean_files(models.ComicBook.objects.filter(directory=directory), dir_path, directory)
    clean_thumbnails(models.Directory.objects.filter(parent=directory))
    clean_thumbnails(models.ComicBook.objects.filter(directory=directory))


def list_directory(user: AbstractBaseUser, directory: models.Directory | None = None, search: str = '',
                   read: bool | None = None) -> list[models.Directory | models.ComicBook]:
    """Return the contents of one directory for one user, reading only.

    `search` matches a folder name, a file name or the ComicInfo fields of a book, and `read`
    filters on the finished flag. Both are applied to the two queries so a filtered listing
    still contains folders and books together, in the same order as an unfiltered one.
    """
    dir_db_query = models.Directory.objects.filter(parent=directory).annotate(
        total=Count('comicbook', distinct=True),
        progress=Count('comicbook__comicstatus', Q(comicbook__comicstatus__finished=True,
                                                   comicbook__comicstatus__user=user), distinct=True),
        finished=ExpressionWrapper(Q(total=F('progress')), output_field=IntegerField()),
        unread=ExpressionWrapper(Q(total__gt=F('progress')), output_field=IntegerField()),
    )

    # A book with no status for this user is simply unread, so the annotations have to
    # stand in for the missing row instead of assuming one exists. The subquery scopes the
    # status to the requester: joining `comicstatus` directly would pick up any user's row,
    # and a book another user had opened would then vanish from this user's browse.
    # OuterRef('selector') because the comic FK stores the book's selector, not its pk.
    own_status = models.ComicStatus.objects.filter(comic=OuterRef('selector'), user=user.id)
    file_db_query = models.ComicBook.objects.filter(directory=directory).annotate(
        progress=Coalesce(Subquery(own_status.values('last_read_page')[:1]),
                          Value(-1, output_field=IntegerField())) + 1,
        finished=Coalesce(Subquery(own_status.values('finished')[:1]),
                          Value(False, output_field=BooleanField())),
        unread=Coalesce(Subquery(own_status.values('unread')[:1]),
                        Value(True, output_field=BooleanField())),
        classification=Case(
            When(directory__isnull=True, then=models.Directory.Classification.C_18),
            default=F('directory__classification'),
            output_field=PositiveSmallIntegerField(choices=models.Directory.Classification.choices)
        )
    )

    if search:
        dir_db_query = dir_db_query.filter(name__icontains=search)
        file_db_query = file_db_query.filter(
            Q(file_name__icontains=search) | Q(metadata_title__icontains=search) | Q(series__icontains=search))

    if read is not None:
        dir_db_query = dir_db_query.filter(finished=read)
        file_db_query = file_db_query.filter(finished=read)

    files = list(dir_db_query) + list(file_db_query)
    # Natural order so "issue 2" sorts before "issue 10", like the reading shelf.
    files.sort(key=lambda x: natural_key(x.title))
    files.sort(key=lambda x: x.type, reverse=True)
    return files


def natural_key(name: str) -> list:
    """Split a file name into text and number chunks so issue 2 sorts before issue 10."""
    return [int(part) if part.isdigit() else part.lower() for part in re.split(r'(\d+)', name) if part]


def natural_order(books: Iterable) -> list:
    return sorted(books, key=lambda book: natural_key(book.file_name))


def clean_directories(directories: QuerySet, dir_path: Path, directory: models.Directory | None = None) -> None:
    dir_db_set = {Path(settings.COMIC_BOOK_VOLUME, x.path) for x in directories}
    dir_list = {x for x in sorted(dir_path.glob('*')) if x.is_dir()}
    # Create new directories db instances
    for new_directory in dir_list - dir_db_set:
        # get_or_create, not save(): another request may have inserted the same directory
        # between the query above and this line, which would leave duplicate rows.
        models.Directory.objects.get_or_create(name=new_directory.name, parent=directory)

    # Remove stale db instances
    for stale_directory in dir_db_set - dir_list:
        models.Directory.objects.filter(name=stale_directory.name, parent=directory).delete()


def clean_files(files: QuerySet, dir_path: Path, directory: models.Directory | None = None) -> None:
    file_list = {x for x in sorted(dir_path.glob('*')) if x.is_file()}
    files_db_set = {Path(dir_path, x.file_name) for x in files}

    # Parse new comics
    books_to_add = []
    for new_comic in file_list - files_db_set:
        if new_comic.suffix.lower() in settings.SUPPORTED_FILES:
            new_book = models.ComicBook(file_name=new_comic.name, directory=directory)
            try:
                archive, archive_type = new_book.get_archive()
                if archive_type == 'archive':
                    new_book.page_count = len(get_archive_files(archive))
                    for field, value in read_metadata(archive).items():
                        setattr(new_book, field, value)
                elif archive_type == 'pdf':
                    new_book.page_count = archive.page_count
            except NotCompatibleArchive:
                # Unreadable/corrupt archive - index the file with no page count
                pass
            new_book.metadata_parsed = True
            books_to_add.append(new_book)

    # ignore_conflicts: a concurrent scan may have indexed the same file, and
    # (directory, file_name) is unique.
    models.ComicBook.objects.bulk_create(books_to_add, ignore_conflicts=True)

    # Remove stale comic instances. A missing file can be a flaky share or a rename in
    # progress, so a book is only deleted after being missing across two scans in a row;
    # otherwise a blip would CASCADE away every user's read history for the directory.
    for stale_comic in files_db_set - file_list:
        stale_book = models.ComicBook.objects.filter(file_name=stale_comic.name, directory=directory).first()
        if stale_book is None:
            continue
        if stale_book.missing_since is None:
            stale_book.missing_since = timezone.now()
            stale_book.save(update_fields=['missing_since'])
        else:
            stale_book.delete()
    # A file that is back on disk clears the flag again, so deletion needs two consecutive
    # scans without the file. Only books found this time are cleared, never the ones just
    # flagged above.
    models.ComicBook.objects.filter(
        directory=directory,
        missing_since__isnull=False,
        file_name__in=[file.name for file in file_list],
    ).update(missing_since=None)

    # Books that were already in the database are not opened on every scan. Metadata is read
    # once per book, so a library that has never been checked is opened one time only.
    for book in files.filter(metadata_parsed=False):
        try:
            archive, archive_type = book.get_archive()
            if archive_type == 'archive':
                for field, value in read_metadata(archive).items():
                    setattr(book, field, value)
        except NotCompatibleArchive:
            pass
        book.metadata_parsed = True
        book.save()


def clean_thumbnails(items: Iterable[models.Directory | models.ComicBook]) -> None:
    for item in items:
        if item.thumbnail and not Path(item.thumbnail.path).exists():
            item.thumbnail.delete()
            item.save()
