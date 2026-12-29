import { createStore } from 'vuex'
import {useToast} from "vue-toast-notification";
import router from "@/router";
import api from "@/api";

// Tokens live in HttpOnly cookies set by the backend, so JavaScript cannot read
// them. Only the user profile is kept in localStorage, to avoid a blank page
// before the first request has been made.
function get_user_from_storage(){
  try {
    return JSON.parse(localStorage.getItem('u'))
  } catch {
    return null
  }
}

// Reading mode is a preference rather than part of the session, so it is kept on its own.
function get_reader_mode_from_storage(){
  const mode = localStorage.getItem('reader_mode')
  return mode === 'scroll' ? 'scroll' : 'paged'
}

// How a page is sized in the pane is kept the same way. 'width' is the page as wide as
// the screen, 'page' is the whole page inside the screen.
function get_reader_fit_from_storage(){
  return localStorage.getItem('reader_fit') === 'page' ? 'page' : 'width'
}

// A percentage of that size. The bounds keep a stray value in localStorage from either
// hiding the page or making it wider than the screen it was sized to.
const MIN_READER_ZOOM = 25;
const MAX_READER_ZOOM = 200;

function get_reader_zoom_from_storage(){
  const stored = localStorage.getItem('reader_zoom')
  // An absent key is "no choice yet", not zero, so it must not be clamped to the floor.
  if (stored === null || stored === '') {
    return 100
  }
  const zoom = Number(stored)
  if (!Number.isFinite(zoom)) {
    return 100
  }
  return Math.min(Math.max(zoom, MIN_READER_ZOOM), MAX_READER_ZOOM)
}

function session_expired_query(next){
  return {
    name: 'login',
    query: {
      next: next,
      error: 'Your session has expired. Please log in again.'
    }
  }
}

export default createStore({
  state: {
    filters: {},
    user: get_user_from_storage(),
    reader_mode: get_reader_mode_from_storage(),
    reader_fit: get_reader_fit_from_storage(),
    reader_zoom: get_reader_zoom_from_storage(),
    classifications: [
      {label: 'G', value: '0'},
      {label: 'PG', value: '1'},
      {label: '12', value: '2'},
      {label: '15', value: '3'},
      {label: '18', value: '4'},
    ],
  },
  getters: {
    is_superuser (state) {
      if (state.user === null){
        return false
      } else {
        return state.user.is_superuser
      }
    },
    isAuthenticated (state) {
      return state.user !== null
    }
  },
  mutations: {
    logOut(state){
      localStorage.removeItem('u')
      state.user = null
    },
    updateUser(state, userData){
      localStorage.setItem('u', JSON.stringify(userData));
      state.user = userData
    },
    setReaderMode(state, mode){
      if (mode !== 'paged' && mode !== 'scroll') {
        return
      }
      localStorage.setItem('reader_mode', mode);
      state.reader_mode = mode
    },
    setReaderFit(state, fit){
      if (fit !== 'width' && fit !== 'page') {
        return
      }
      localStorage.setItem('reader_fit', fit);
      state.reader_fit = fit
    },
    setReaderZoom(state, zoom){
      const clamped = Math.min(Math.max(Number(zoom), MIN_READER_ZOOM), MAX_READER_ZOOM)
      if (!Number.isFinite(clamped)) {
        return
      }
      localStorage.setItem('reader_zoom', String(clamped));
      state.reader_zoom = clamped
    },
  },
  actions: {
    obtainToken(context, {username, password}){
      const payload = {
        username: username,
        password: password
      }
      // The response body is empty: the backend stores the tokens as HttpOnly cookies.
      api.post('/api/token/', payload)
        .then(() => api.get('/api/account'))
        .then((response) => {
          context.commit('updateUser', response.data)
          // Return to the page the session expired on. The guards put that page in the login
          // route's query, and an API address is not a page, so a blank screen here means
          // something put an API address there instead.
          if ('next' in router.currentRoute.value.query) {
            router.push(router.currentRoute.value.query.next)
          } else {
            router.push('browse')
          }
        })
        .catch((error) => {
          const $toast = useToast();
          const data = error.response?.data ?? {};
          if (data.detail) {
            $toast.error(data.detail, {position:'top'});
          }
          if (data.username) {
            $toast.error("Username: " + data.username, {position:'top'});
          }
          if (data.password) {
            $toast.error("Password: " + data.password, {position:'top'});
          }
        })
    },
    refreshToken(){
      if (!this.state.user) {
        return Promise.reject(new Error('Not logged in'));
      }

      // Single-flight: several requests can 401 at once (a view often fires three), and the
      // refresh token is single-use server-side, so N parallel refreshes would rotate it N
      // times - the first wins and the rest fail and log a valid session out. Share one.
      if (this._refreshPromise) {
        return this._refreshPromise;
      }

      this._refreshPromise = api.post('/api/token/refresh/', {})
        .then((response) => response.data)
        .catch((error) => {
          console.error('Token refresh failed:', error);
          this.commit('logOut');
          router.push(session_expired_query(router.currentRoute.value.fullPath));
          throw error;
        })
        .finally(() => {
          this._refreshPromise = null;
        });

      return this._refreshPromise;
    },
    // Check that the cookie still identifies the user stored in localStorage.
    restoreSession(){
      if (!this.state.user) {
        return Promise.resolve(null);
      }

      return api.get('/api/account')
        .then((response) => {
          this.commit('updateUser', response.data);
          // A session that is being used should not age out while it is used. The
          // refresh token is exchanged once (the backend blacklists the old one), so
          // spending it here slides the whole window forward from this visit rather
          // than waiting for some request to be rejected and renewed. A failed
          // exchange logs out through refreshToken's own handler.
          this.dispatch('refreshToken').catch(() => null);
          return response.data;
        })
        .catch((error) => {
          if (error.response?.status === 401) {
            this.commit('logOut');
            router.push({ name: 'login' });
          }
          return null;
        });
    },
    logout(){
      const wasLoggedIn = this.state.user !== null;
      this.commit('logOut');

      if (!wasLoggedIn) {
        return Promise.resolve(null);
      }

      return api.post('/api/token/blacklist/', {})
        .catch((error) => {
          console.error('Error blacklisting token:', error);
        });
    }
  },
  modules: {
  }
})
