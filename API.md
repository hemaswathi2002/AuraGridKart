# API v1

Base `/api/v1`, always through the gateway. Auth is `Authorization: Bearer <access token>`.

Success: `{success:true, data, meta?, request_id}`. Error: `{success:false, error:{code,message}, request_id}`.
Lists take `?page=&limit=` (max 100) and return `meta {page,limit,total}`. All money is integer paise, including `min_price` and `max_price`.

Status codes: 400 validation, 401, 403, 404, 409 conflict or out of stock or duplicate, 422 business rule, 429 rate limit, 503 a dependency is down.

| Method and path | Access | Notes |
| --- | --- | --- |
| POST `/auth/register`, `/auth/login` | public | user, access_token, refresh_token |
| POST `/auth/refresh` | public | `{refresh_token}` -> new access token |
| POST `/auth/logout`, GET `/auth/me` | signed in | logout revokes all refresh tokens |
| GET, PUT `/users/me/profile` | signed in | |
| GET, POST `/users/me/addresses`, PUT, DELETE `/users/me/addresses/:id` | signed in | |
| GET `/categories`, `/categories/:slug` | public | |
| GET `/products` | public | `category, search, brand (comma list), min_price, max_price, rating, sort=price_asc\|price_desc\|newest\|rating`; `meta.brands` lists filter options |
| GET `/products/featured` | public | `{trending, deals}` |
| GET `/products/:slug`, `/products/:id/related` | public | |
| GET, DELETE `/cart` | signed in | GET `/cart/items` is an alias of GET `/cart` |
| POST `/cart/items`, PUT, DELETE `/cart/items/:product_id` | signed in | max 10 per item |
| POST `/orders` | signed in | `{address_id, payment_method: COD\|MOCK_UPI\|MOCK_CARD}` |
| GET `/orders`, `/orders/:id`, POST `/orders/:id/cancel` | signed in | own orders; cancel while placed or packed |
| POST `/payments/mock/initiate`, `/payments/mock/confirm`, GET `/payments/order/:order_id` | signed in | |
| POST `/media/presign`, DELETE `/media` | admin | presign: `{file_name, file_type, file_size, folder}` |
| POST, PUT, DELETE `/admin/categories[/:id]` | admin | |
| POST, PUT, DELETE `/admin/products[/:id]`, PATCH `/admin/products/:id/stock` | admin | delete archives |
| GET `/admin/orders[/:id]`, PATCH `/admin/orders/:id/status` | admin | status only moves forward |
| GET `/admin/users`, PATCH `/admin/users/:id/status` | admin | `active` or `blocked` |
| GET `/admin/dashboard/stats` | admin | |

Every service serves `GET /health` on its own port. Internal routes (`/internal/*`) need `x-internal-key` and are not exposed by the gateway.

Not implemented from the spec's optional or v1.1 list: forgot/reset password, cart coupons.
