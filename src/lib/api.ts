export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface ApiRequestOptions<TBody = unknown> {
	path: string;
	method?: HttpMethod;
	body?: TBody;
	headers?: Record<string, string>;
	cache?: RequestCache;
	nextOptions?: NextFetchRequestConfig;
}

export interface ApiResponse<T> {
	data: T;
	status: number;
}

// Simple token storage using localStorage; in Next.js App Router, access only on client.
export const tokenStorage = {
	get(): string | null {
		if (typeof window === 'undefined') return null;
		return localStorage.getItem('auth_token');
	},
	set(token: string) {
		if (typeof window === 'undefined') return;
		localStorage.setItem('auth_token', token);
	},
	clear() {
		if (typeof window === 'undefined') return;
		localStorage.removeItem('auth_token');
	},
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

export async function apiFetch<TResponse, TBody = unknown>(options: ApiRequestOptions<TBody>): Promise<ApiResponse<TResponse>> {
	const { path, method = 'GET', body, headers, cache, nextOptions } = options;
	const url = `${API_BASE_URL}${path}`;

	const authToken = tokenStorage.get();
	const requestHeaders: HeadersInit = {
		'Content-Type': 'application/json',
		...headers,
	};
	if (authToken) {
		(requestHeaders as Record<string, string>)['Authorization'] = `Bearer ${authToken}`;
	}

	const res = await fetch(url, {
		method,
		headers: requestHeaders,
		body: body ? JSON.stringify(body) : undefined,
		cache,
		// @ts-expect-error next options type
		next: nextOptions,
	});

	if (!res.ok) {
		// Attempt to parse error text
		const text = await res.text();
		throw new Error(text || `Request failed with status ${res.status}`);
	}

	const contentType = res.headers.get('Content-Type') ?? '';
	let data: any;
	if (contentType.includes('application/json')) {
		data = await res.json();
	} else if (contentType.includes('text/plain')) {
		const text = await res.text();
		try {
			data = JSON.parse(text);
		} catch {
			data = text;
		}
	} else if (res.status === 204) {
		data = null;
	} else {
		data = await res.text();
	}

	return { data: data as TResponse, status: res.status };
}

export const api = {
	// Health
	healthz: () => apiFetch<string>({ path: '/healthz' }),
	dbHealth: () => apiFetch<string>({ path: '/db/health' }),

	// Auth
	register: (body: {
		name: string; email: string; password: string;
		address: string; city: string; state: string; country: string;
		cuisine_type: string; latitude: number; longitude: number;
	}) => apiFetch<{ token: string }, typeof body>({ path: '/restaurants/register', method: 'POST', body }),
	login: (body: { email: string; password: string; }) => apiFetch<{ token: string }, typeof body>({ path: '/restaurants/login', method: 'POST', body }),
	logout: () => apiFetch<null>({ path: '/restaurants/logout', method: 'POST' }),
	me: () => apiFetch<{
		id: number; name: string; cuisine_type: string; address: string; city: string; state: string; country: string;
		latitude: number; longitude: number; avg_rating: number; total_reviews: number; created_at: string; updated_at: string; email: string;
	}>({ path: '/restaurants/me' }),
	updateMe: (body: {
		name: string; address: string; city: string; state: string; country: string; cuisine_type: string; latitude: number; longitude: number;
	}) => apiFetch<null, typeof body>({ path: '/restaurants/me', method: 'PUT', body }),

	// Photos
	addProfilePhoto: (body: { photo_url: string }) => apiFetch<{ id: number }, typeof body>({ path: '/restaurants/me/profile-photos', method: 'POST', body }),
	listProfilePhotos: () => apiFetch<Array<{ ID: number; PhotoURL: string }>>({ path: '/restaurants/me/profile-photos' }),
	deleteProfilePhoto: (body: { id: number }) => apiFetch<null, typeof body>({ path: '/restaurants/me/profile-photos', method: 'DELETE', body }),

	addMenuPhoto: (body: { photo_url: string; dish_id?: number }) => apiFetch<{ id: number }, typeof body>({ path: '/restaurants/me/menu-photos', method: 'POST', body }),
	deleteMenuPhoto: (body: { id: number }) => apiFetch<null, typeof body>({ path: '/restaurants/me/menu-photos', method: 'DELETE', body }),
	listMenuPhotosByRestaurant: (restaurant_id: number) => apiFetch<Array<{ ID: number; RestaurantID: number; DishID: number | null; PhotoURL: string }>>({ path: `/menu-photos?restaurant_id=${restaurant_id}` }),

	// Dishes
	createDish: (body: { name: string; description: string; price: number; photo_url: string }) => apiFetch<{ id: number }, typeof body>({ path: '/restaurants/me/dishes', method: 'POST', body }),
	listMyDishes: () => apiFetch<Array<{ id: number; restaurant_id: number; name: string; description: string; price: number; avg_rating: number; total_reviews: number; photo_url: string; created_at: string; updated_at: string }>>({ path: '/restaurants/me/dishes' }),
	getDishPublic: (id: number) => apiFetch<{ id: number; restaurant_id: number; name: string; description: string; price: number; avg_rating: number; total_reviews: number; photo_url: string; created_at: string; updated_at: string }>({ path: `/dishes/${id}` }),
	updateDish: (id: number, body: { name: string; description: string; price: number; photo_url: string }) => apiFetch<null, typeof body>({ path: `/restaurants/me/dishes/${id}`, method: 'PUT', body }),
	deleteDish: (id: number) => apiFetch<null>({ path: `/restaurants/me/dishes/${id}`, method: 'DELETE' }),

	// Stories
	createStory: (body: { media_url: string; caption: string; expires_at: string }) => apiFetch<{ id: number }, typeof body>({ path: '/restaurants/me/stories', method: 'POST', body }),
	listMyStories: () => apiFetch<Array<{ id: number; restaurant_id: number; media_url: string; caption: string; created_at: string; expires_at: string; is_active: boolean }>>({ path: '/restaurants/me/stories' }),

	// Ratings/Reviews
	myRestaurantReviews: () => apiFetch<any[]>({ path: '/restaurants/me/reviews' }),
	myRestaurantRatings: () => apiFetch<{ avg_rating: number; total_reviews: number }>({ path: '/restaurants/me/ratings' }),
	dishReviews: (id: number) => apiFetch<any[]>({ path: `/dishes/${id}/reviews` }),
	dishRatings: (id: number) => apiFetch<{ avg_rating: number; total_reviews: number }>({ path: `/dishes/${id}/ratings` }),
};
