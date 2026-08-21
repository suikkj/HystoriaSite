import { baseApi } from './baseApi';

export const campanhasApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCampanhas: builder.query({
      query: () => ({ url: '/api/campanhas', method: 'GET' }),
      providesTags: ['Campanhas'],
    }),
    getCampanhaById: builder.query({
      query: (id) => ({ url: `/api/campanhas/${id}`, method: 'GET' }),
      providesTags: (result, error, id) => [{ type: 'Campanhas', id }],
    }),
    createCampanha: builder.mutation({
      query: (campanhaData) => ({
        url: '/api/campanhas',
        method: 'POST',
        data: campanhaData,
      }),
      invalidatesTags: ['Campanhas'],
    }),
    deleteCampanha: builder.mutation({
      query: (id) => ({
        url: `/api/campanhas/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Campanhas'],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetCampanhasQuery,
  useGetCampanhaByIdQuery,
  useCreateCampanhaMutation,
  useDeleteCampanhaMutation,
} = campanhasApi;
