import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const api = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('@/api', () => ({ default: api }))

import TheRecentTable from '@/components/TheRecentTable.vue'

function mountTable() {
  return mount(TheRecentTable, { global: { stubs: { paginate: true, 'font-awesome-icon': true } } })
}

beforeEach(() => {
  vi.useFakeTimers()
  api.get.mockReset()
  api.get.mockImplementation((url) => {
    if (url === '/api/account/feed_id/') {
      return Promise.resolve({ data: { feed_id: 'f1' } })
    }
    return Promise.resolve({
      data: {
        count: 2,
        results: [
          { id: 1, selector: 'a1', file_name: 'Alpha', date_added: new Date(), unread: true },
          { id: 2, selector: 'a2', file_name: 'Beta', date_added: new Date(), unread: false, finished: true, last_read_page: 3, page_count: 5 }
        ]
      }
    })
  })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('TheRecentTable', () => {
  it('marks every row checkbox when select all is ticked', async () => {
    const wrapper = mountTable()
    await flushPromises()

    const boxes = wrapper.findAll('tbody input[type="checkbox"]')
    expect(boxes).toHaveLength(2)
    const checked = () => boxes.map((box) => box.element.checked)

    await wrapper.get('input[aria-label="Select all"]').setChecked()
    expect(checked()).toEqual([true, true])

    await wrapper.get('input[aria-label="Select all"]').setChecked(false)
    expect(checked()).toEqual([false, false])
  })
})
