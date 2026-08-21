import { baseApi } from './baseApi';

export const dataApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getSpecies: builder.query({
      query: () => ({ url: '/api/data/species', method: 'GET' }),
      transformResponse: (res) => Object.entries(res).map(([name, data]) => ({ name, ...data })),
      keepUnusedDataFor: 3600,
    }),
    getClasses: builder.query({
      query: () => ({ url: '/api/data/classes', method: 'GET' }),
      transformResponse: (res) => Object.entries(res).map(([name, data]) => ({ name, ...data })),
      keepUnusedDataFor: 3600,
    }),
    getBackgrounds: builder.query({
      query: () => ({ url: '/api/data/backgrounds', method: 'GET' }),
      transformResponse: (res) => Object.entries(res).map(([name, data]) => ({ name, ...data })),
      keepUnusedDataFor: 3600,
    }),
    getSkills: builder.query({
      query: () => ({ url: '/api/data/skills', method: 'GET' }),
      transformResponse: (res) => Object.entries(res).map(([name, data]) => ({ name, ...data })),
      keepUnusedDataFor: 3600,
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetSpeciesQuery,
  useGetClassesQuery,
  useGetBackgroundsQuery,
  useGetSkillsQuery,
} = dataApi;
