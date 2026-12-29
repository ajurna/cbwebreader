import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const api = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }))

vi.mock('@/api', () => ({ default: api }))

import TheRecentTable from '@/components/TheRecentTable.vue'

const COMICS = [
  { selector: 'a1', file_name: 'Alpha', date_added: new Date(), unread: true, page_count: 5, last_read_page: 0 },
  { selector: 'b2', file_name: 'Beta', date_added: new Date(), unread: false, finished: true, page_count: 3, last_read_page: 3 },
]

function mountTable() {
  return mount(TheRecentTable, {
    global: { stubs: { paginate: true, 'font-awesome-icon': true, 'router-link': { template: '<a><slot /></a>' } } },
  })
}

beforeEach(() => {
  api.get.mockReset()
  api.put.mockReset()
  api.get.mockResolvedValue({ data: { count: 2, results: COMICS } })
  api.put.mockResolvedValue({ data: {} })
})

describe('TheRecentTable', () => {
  it('keys the rows by selector, which is what the serializer actually sends', async () => {
    const wrapper = mountTable()
    await flushPromises()

    // The serializer has no id field, so a :key="item.id" would be undefined on every row
    // and Vue would patch rows positionally, keeping the previous page's content.
    // The serializer has no id field, so a :key="item.id" would be undefined on every row
    // and Vue would patch rows positionally, keeping the previous page's content.
    const rowKeys = wrapper.findAll('tbody tr').map((row) => row.element.__vnode?.key)
    expect(rowKeys).toEqual(['a1', 'b2'])
  })

  it('select-all checks every row box on screen', async () => {
    const wrapper = mountTable()
    await flushPromises()

    const boxes = wrapper.findAll('tbody input[type="checkbox"]')
    await wrapper.find('thead input[type="checkbox"]').setValue(true)

    expect(wrapper.vm.selected).toEqual(['a1', 'b2'])
    expect(boxes.map((box) => box.element.checked)).toEqual([true, true])

    await wrapper.find('thead input[type="checkbox"]').setValue(false)
    expect(wrapper.vm.selected).toEqual([])
    expect(boxes.map((box) => box.element.checked)).toEqual([false, false])
  })

  it('marks exactly the selected rows, not whatever the DOM says', async () => {
    const wrapper = mountTable()
    await flushPromises()

    await wrapper.findAll('tbody input[type="checkbox"]')[0].setValue(true)
    expect(wrapper.vm.selected).toEqual(['a1'])

    // Replacing the data (a search, a page flip) used to leave the checkboxes checked in
    // reused DOM nodes, so bulk actions hit comics no longer on screen.
    // A real refetch clears the selection with the new data; the DOM box below is the
    // stale checked state the old code left behind in a reused node.
    wrapper.vm.comics = [COMICS[1]]
    wrapper.vm.selected = []
    await wrapper.vm.$nextTick()

    const boxes = wrapper.findAll('tbody input[type="checkbox"]')
    expect(boxes.map((box) => box.element.checked)).toEqual([false])
    await boxes[0].setValue(true)
    wrapper.vm.func_selected = 'mark_read'
    await wrapper.vm.performFunction()
    await flushPromises()

    expect(api.put).toHaveBeenCalledWith('/api/action/mark_read/', { selectors: ['b2'] })
    // The selection is cleared with the new data, so the same action cannot fire twice.
    expect(wrapper.vm.selected).toEqual([])
    expect(boxes[0].element.checked).toBe(false)
  })
})