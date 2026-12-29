import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() }))
const store = vi.hoisted(() => ({
  state: {
    user: { username: 'admin', email: 'admin@example.com' },
    classifications: [{ label: 'G', value: '0' }],
  },
  getters: { isAuthenticated: true, is_superuser: true },
  commit: vi.fn(),
}))
const router = vi.hoisted(() => ({ currentRoute: { value: { query: {}, fullPath: '/account' } }, push: vi.fn() }))

vi.mock('@/api', () => ({ default: api }))
vi.mock('@/store', () => ({ default: store }))
vi.mock('@/router', () => ({ default: router }))
vi.mock('vue-toast-notification', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }))

import TheAccountForm from '@/components/TheAccountForm.vue'
import InitialSetup from '@/components/InitialSetup.vue'
import AddUser from '@/components/AddUser.vue'
import ComicCard from '@/components/ComicCard.vue'
import UserEdit from '@/components/UserEdit.vue'

function mountForm(component, options = {}) {
  return mount(component, {
    props: options.props ?? {},
    global: {
      stubs: {
        paginate: true,
        'font-awesome-icon': true,
        'confirm-button': true,
        'router-link': { template: '<a><slot /></a>' },
      },
      mocks: { $router: router, $route: { query: {} }, $store: store },
    },
  })
}

const cardData = {
  selector: 'a1', title: 'Alpha', type: 'Directory', classification: '0',
  progress: 1, total: 2, thumbnail: '/static/img/placeholder.png',
}

describe('form submits prevent the native navigation', () => {
  // Without .prevent the browser GETs the current URL with every field in the query
  // string, putting passwords in the address bar, history and server logs.
  it.each([
    ['TheAccountForm', TheAccountForm, {}],
    ['InitialSetup', InitialSetup, {}],
    ['AddUser', AddUser, {}],
    ['ComicCard', ComicCard, { props: { data: cardData } }],
    ['UserEdit', UserEdit, { props: { user: { id: 1, username: 'admin', email: 'admin@example.com', classification: 0 } } }],
  ])('%s keeps its submit event from navigating', async (_name, component, options) => {
    api.get.mockResolvedValue({ data: { results: [], count: 0 } })
    api.post.mockResolvedValue({ data: { id: 1, username: 'newbie' } })
    api.patch.mockResolvedValue({ data: { password: 'x' } })
    api.put.mockResolvedValue({ data: [{ classification: '0' }] })
    api.delete.mockResolvedValue({ data: {} })

    const wrapper = mountForm(component, options)
    await flushPromises()

    const event = new Event('submit', { bubbles: true, cancelable: true })
    wrapper.find('form').element.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
  })
})