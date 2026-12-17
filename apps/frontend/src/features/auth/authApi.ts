import { createApi } from '@reduxjs/toolkit/query/react';
import { axiosBaseQuery } from '../../utils/axiosBaseQuery';
import { setAccessToken, setAuthenticatedUser } from './authSlice';

export const authApi = createApi({
  reducerPath: 'authApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: ['AuthUser'],
  endpoints: build => ({
    login: build.mutation<
      { accessToken: string; user: AuthenticatedUser },
      { email: string; password: string }
    >({
      query: credentials => ({
        url: '/auth/login',
        method: 'POST',
        data: credentials,
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setAccessToken({ accessToken: data.accessToken }));
          dispatch(setAuthenticatedUser({ user: data.user }));
          dispatch(
            authApi.util.updateQueryData(
              'getAuthenticatedUser', // todo entre setCredential et getAuthenticatedUSer, redondance
              undefined,
              () => data.user,
            ),
          );
        } catch (e) {
          console.log('[ERROR] login', e);
        }
      },
      invalidatesTags: ['AuthUser'],
    }),

    register: build.mutation<void, RegisterPayload>({
      query: payload => ({
        url: '/auth/register',
        method: 'POST',
        data: payload,
      }),
    }),

    logout: build.mutation<void, void>({
      query: () => ({
        url: '/auth/logout',
        method: 'POST',
      }),
      invalidatesTags: ['AuthUser'],
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          // dispatch(logout());
          dispatch(setAccessToken({ accessToken: null }));
          dispatch(setAuthenticatedUser({ user: null }));
          dispatch(
            authApi.util.updateQueryData(
              'getAuthenticatedUser',
              undefined,
              () => undefined,
            ),
          );
        } catch (e) {
          console.log('[ERROR] logout', e);
        }
      },
    }),

    getAuthenticatedUser: build.query<AuthenticatedUser | undefined, void>({
      query: () => ({ url: '/auth/whoami', method: 'GET' }),
      providesTags: ['AuthUser'],
    }),

    refreshToken: build.mutation<
      { accessToken: string; user: AuthenticatedUser },
      void
    >({
      query: () => {
        return { url: '/auth/refresh', method: 'POST' };
      },
    }),
  }),
});

export type AuthenticatedUser = {
  id: number;
  firstname: string;
  lastname: string;
};

export type RegisterPayload = {
  firstname: string;
  lastname: string;
  email: string;
  password: string;
};

export const {
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useGetAuthenticatedUserQuery,
  useRefreshTokenMutation,
} = authApi;
