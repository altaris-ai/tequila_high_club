# Admin Action Matrix

## Overview
Maps every admin action to its API endpoint, HTTP method, and effect.

## Actions by Section

### User Management
| Action | Method | Endpoint | Effect |
|--------|--------|----------|--------|
| List users | GET | `/api/admin/users?page=&search=&tier=` | Paginated user list |
| View user detail | GET | `/api/admin/users/:id` | User profile + stats |
| Export users | GET | `/api/admin/users` | Download as CSV |

### Events
| Action | Method | Endpoint | Effect |
|--------|--------|----------|--------|
| Create event | POST | `/api/admin/events` | Insert new event |
| List events | GET | `/api/events` | All events |
| Feature event | PATCH | `/api/admin/events/:id/feature` | Toggle isFeatured |

### Venues
| Action | Method | Endpoint | Effect |
|--------|--------|----------|--------|
| List venues | GET | `/api/admin/venues?page=&status=` | Paginated venue list |

### Transactions
| Action | Method | Endpoint | Effect |
|--------|--------|----------|--------|
| List transactions | GET | `/api/admin/transactions?page=&status=` | Paginated audit log |

### Content Moderation
| Action | Method | Endpoint | Effect |
|--------|--------|----------|--------|
| List posts | GET | `/api/admin/posts?page=` | Paginated community posts |
| Delete post | DELETE | `/api/admin/posts/:id` | Remove post |
| Feature post | PATCH | `/api/admin/posts/:id/feature` | Toggle isFeatured |
| List reports | GET | `/api/admin/reports?status=` | Filtered content reports |
| Resolve report | PATCH | `/api/admin/reports/:id/resolve` | Set resolution + status |
| List bans | GET | `/api/admin/bans` | Active user bans |
| Ban user | POST | `/api/admin/bans` | Create ban record |
| Lift ban | PATCH | `/api/admin/bans/:id/lift` | Deactivate ban |

### Stories
| Action | Method | Endpoint | Effect |
|--------|--------|----------|--------|
| List stories | GET | `/api/admin/stories?page=` | Paginated stories + user join |
| Delete story | DELETE | `/api/admin/stories/:id` | Remove story |

### Live Shopping
| Action | Method | Endpoint | Effect |
|--------|--------|----------|--------|
| List sellers | GET | `/api/admin/sellers?page=` | Sellers + product counts |
| Update seller status | PATCH | `/api/admin/sellers/:id/status` | Approve/reject/suspend |
| List streams | GET | `/api/admin/live-streams?page=` | Streams + seller info |
| End stream | PATCH | `/api/admin/live-streams/:id/end` | Force-end live stream |
| List orders | GET | `/api/admin/live-shopping/orders?page=` | Shopping orders |

### Subscriptions
| Action | Method | Endpoint | Effect |
|--------|--------|----------|--------|
| List subscriptions | GET | `/api/admin/subscriptions?page=` | Subs + tier breakdown |

### Scans
| Action | Method | Endpoint | Effect |
|--------|--------|----------|--------|
| List scans | GET | `/api/admin/scans?page=` | Scan history + user join |

### Notifications
| Action | Method | Endpoint | Effect |
|--------|--------|----------|--------|
| Overview | GET | `/api/admin/notifications` | Recent notifications + unread count |

### Featured Content
| Action | Method | Endpoint | Effect |
|--------|--------|----------|--------|
| Feature tequila | PATCH | `/api/admin/tequilas/:id/feature` | Toggle isFeatured |
| Feature brand | PATCH | `/api/admin/brands/:id/feature` | Toggle isFeatured |
| Feature venue | PATCH | `/api/admin/venues/:id/feature` | Toggle isFeatured |
| Feature event | PATCH | `/api/admin/events/:id/feature` | Toggle isFeatured |

### Advertising
| Action | Method | Endpoint | Effect |
|--------|--------|----------|--------|
| List campaigns | GET | `/api/admin/ad-campaigns` | All ad campaigns |
| List ad slots | GET | `/api/admin/ad-slots` | All ad slot bookings |
| Update campaign status | PATCH | `/api/admin/ad-campaigns/:id/status` | Activate/pause/end |

### Audit Trail
| Action | Method | Endpoint | Effect |
|--------|--------|----------|--------|
| List audit logs | GET | `/api/admin/audit-logs` | Full audit trail |

### Admin Stats
| Action | Method | Endpoint | Effect |
|--------|--------|----------|--------|
| Get all stats | GET | `/api/admin/stats` | 35-field KPI response |
| Profile stats | GET | `/api/admin/profiles/stats` | Profile analytics |

## Authentication
All admin endpoints require:
1. `authMiddleware` - Valid authenticated session
2. `adminMiddleware` - User must have admin role
