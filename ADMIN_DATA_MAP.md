# Admin Dashboard Data Map

## Overview
Maps every admin dashboard section to its backend data source, API endpoint, and database tables.

## Section → Data Source Mapping

| Section | API Endpoint | DB Tables | Query Type |
|---------|-------------|-----------|------------|
| Overview KPIs | `GET /api/admin/stats` | users, tequilas, brands, venues, transactions, communityPosts, postComments, events, masterclasses, liveStreams, affiliates, contentReports, scanHistory, distilleries, liveShoppingSellers, liveShoppingOrders, appSubscriptions, stories, inAppNotifications, userBans, contentViolations, adCampaigns, shotGifts | Aggregated counts |
| User Management | `GET /api/admin/users` | users | Paginated list |
| Events | `GET /api/events`, `POST /api/admin/events` | events | CRUD |
| Venues | `GET /api/admin/venues` | venues | Paginated list |
| Brands | `GET /api/brands` | brands | Full list |
| Distilleries | `GET /api/distilleries` | distilleries | Full list |
| Tequilas | `GET /api/tequilas` | tequilas | Paginated list |
| Transactions | `GET /api/admin/transactions` | paymentAuditLog, shotGifts, refundRequests, venuePayouts | Paginated list |
| Live Shopping - Sellers | `GET /api/admin/sellers` | liveShoppingSellers, users, liveShoppingProducts | Paginated + join |
| Live Shopping - Streams | `GET /api/admin/live-streams` | liveStreams, users | Paginated + join |
| Advertising | `GET /api/admin/ad-campaigns`, `GET /api/admin/ad-slots` | adCampaigns, adPlacements, adSlotBookings | Full list |
| Affiliates | `GET /api/admin/affiliates` | affiliates | Component-managed |
| Moderation | `GET /api/admin/posts`, `GET /api/admin/reports`, `GET /api/admin/bans` | communityPosts, contentReports, userBans | Paginated |
| Stories | `GET /api/admin/stories` | stories, users | Paginated + join |
| Subscriptions | `GET /api/admin/subscriptions` | appSubscriptions | Paginated + aggregated |
| Scans | `GET /api/admin/scans` | scanHistory, users | Paginated + join |
| Notifications | `GET /api/admin/notifications` | inAppNotifications | Paginated |
| Profiles | `GET /api/admin/profiles/stats` | users | Aggregated |
| Audit Trail | `GET /api/admin/audit-logs` | auditLogs | Full list |
| Analytics | Component: AnalyticsCharts | Multiple tables via stats | Component-managed |
| Behavioral Data | Component: N/A | Multiple | Placeholder |
| Team & Roles | Component: TeamManagement | N/A | Component-managed |
| Intelligence | Component: BusinessIntelligence | N/A | Component-managed |
| Compliance | Component: ComplianceCenter | N/A | Component-managed |
| Content | `GET /api/masterclasses` | masterclasses | Full list |
| Settings | N/A | Configuration | Static UI |

## KPI Stats Fields (35 total)

| Field | Source Table | Computation |
|-------|------------|-------------|
| totalUsers | users | COUNT(*) |
| newUsersToday | scanHistory | COUNT WHERE createdAt >= today (proxy) |
| newUsersWeek | scanHistory | COUNT WHERE createdAt >= 7 days ago |
| newUsersMonth | scanHistory | COUNT WHERE createdAt >= month start |
| totalTequilas | tequilas | COUNT(*) |
| totalBrands | brands | COUNT(*) |
| totalVenues | venues | COUNT(*) |
| activeVenues | venues | COUNT WHERE isActive = true |
| totalTransactions | paymentAuditLog | COUNT(*) |
| pendingTransactions | paymentAuditLog | COUNT WHERE status = 'pending' |
| totalRevenue | shotGifts | SUM(platformFee) WHERE status = 'redeemed' |
| monthlyRevenue | shotGifts | SUM(platformFee) WHERE redeemed this month |
| totalAdRevenue | adCampaigns | SUM(spent) |
| monthlyAdRevenue | adCampaigns | SUM(spent) this month |
| totalPosts | communityPosts | COUNT(*) |
| totalComments | postComments | COUNT(*) |
| totalEvents | events | COUNT(*) |
| totalMasterclasses | masterclasses | COUNT(*) |
| totalLiveStreams | liveStreams | COUNT(*) |
| activeLiveStreams | liveStreams | COUNT WHERE status = 'live' |
| totalAffiliates | affiliates | COUNT(*) |
| pendingReports | contentReports | COUNT WHERE status = 'pending' |
| totalScans | scanHistory | COUNT(*) |
| totalDistilleries | distilleries | COUNT(*) |
| totalSellers | liveShoppingSellers | COUNT(*) |
| pendingSellerApprovals | liveShoppingSellers | COUNT WHERE status = 'pending' |
| activeSellers | liveShoppingSellers | COUNT WHERE status = 'approved' |
| liveShoppingRevenue | liveShoppingOrders | SUM(platformFee) WHERE status = 'paid' |
| liveShoppingOrders | liveShoppingOrders | COUNT(*) |
| activeSubscriptions | appSubscriptions | COUNT WHERE status = 'active' |
| totalStories | stories | COUNT(*) |
| totalNotifications | inAppNotifications | COUNT(*) |
| activeBans | userBans | COUNT WHERE isActive = true |
| totalViolations | contentViolations | COUNT(*) |
