import { baseApi } from './baseApi';

export const fichasApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getFichas: builder.query({
      query: () => ({ url: '/api/fichas', method: 'GET' }),
      providesTags: ['Fichas'],
    }),
    getFichaById: builder.query({
      query: (id) => ({ url: `/api/fichas/${id}`, method: 'GET' }),
      providesTags: (result, error, id) => [{ type: 'Fichas', id }],
    }),
    createFicha: builder.mutation({
      query: (fichaData) => ({
        url: '/api/fichas',
        method: 'POST',
        data: fichaData,
      }),
      invalidatesTags: ['Fichas'],
    }),
    deleteFicha: builder.mutation({
      query: (id) => ({
        url: `/api/fichas/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Fichas'],
    }),
    updateInfoGeral: builder.mutation({
      query: ({ id, data }) => ({
        url: `/api/fichas/${id}/info`,
        method: 'POST',
        data,
      }),
      async onQueryStarted({ id, data }, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          fichasApi.util.updateQueryData('getFichaById', id, (draft) => {
            Object.assign(draft, data);
          })
        );
        try {
          await queryFulfilled;
        } catch {
          patchResult.undo();
        }
      },
      invalidatesTags: (result, error, { id }) => [{ type: 'Fichas', id }],
    }),
    updatePV: builder.mutation({
      query: ({ id, data }) => ({
        url: `/api/fichas/${id}/pontos`,
        method: 'POST',
        data,
      }),
      async onQueryStarted({ id, data }, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          fichasApi.util.updateQueryData('getFichaById', id, (draft) => {
            Object.assign(draft, data);
          })
        );
        try {
          await queryFulfilled;
        } catch {
          patchResult.undo();
        }
      },
      invalidatesTags: (result, error, { id }) => [{ type: 'Fichas', id }],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetFichasQuery,
  useGetFichaByIdQuery,
  useCreateFichaMutation,
  useDeleteFichaMutation,
  useUpdatePVMutation,
  useUpdateInfoGeralMutation,
} = fichasApi;
