from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('comic', '0052_comicbook_artist_comicbook_issue_number_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='comicbook',
            name='missing_since',
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]