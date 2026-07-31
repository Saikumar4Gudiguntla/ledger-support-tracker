const NAME_KEY = 'st_user_name';

export function getName() {
  return localStorage.getItem(NAME_KEY) || 'Saikumar';
}

export function setName(name) {
  localStorage.setItem(NAME_KEY, name);
}

async function request(path, options = {}) {
  const currentName = getName();
  const headers = {
    'Content-Type': 'application/json',
    'X-User-Name': currentName,
    ...(options.headers || {}),
  };

  const res = await fetch(`/api${path}`, { ...options, headers });

  const isCsv = res.headers.get('content-type')?.includes('text/csv');
  if (isCsv) return res.blob();

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}

export const api = {
  contracts: {
    list: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/contracts${qs ? `?${qs}` : ''}`);
    },
    create: (payload) => request('/contracts', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id, payload) => request(`/contracts/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
    remove: (id) => request(`/contracts/${id}`, { method: 'DELETE' }),
  },

  tracker: {
    list: (includeAll) => request(`/tracker${includeAll ? '?includeAll=1' : ''}`),
    update: (contractId, payload) =>
      request(`/tracker/${contractId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  },

  dashboard: {
    summary: () => request('/dashboard/summary'),
  },

  activity: {
    list: (limit = 50) => request(`/activity?limit=${limit}`),
  },

  exportContractsCsv: () => request('/export/contracts.csv'),
};
