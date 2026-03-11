export type Role = 'ADMIN' | 'WAREHOUSE' | 'DRIVER' | 'CUSTOMER';
export type OrderStatus = 'PENDING'|'CONFIRMED'|'PROCESSING'|'READY_FOR_DISPATCH'|'IN_TRANSIT'|'DELIVERING'|'DELIVERED'|'CANCELLED'|'RETURNED';
export type PaymentStatus = 'UNPAID'|'PAID'|'PARTIAL'|'REFUNDED';
export type TruckStatus = 'IDLE'|'LOADED'|'IN_TRANSIT'|'DELIVERING'|'RETURNED'|'MAINTENANCE';

export interface User { id:string; name:string; email:string; phone?:string; role:Role; isActive:boolean; createdAt:string; }
export interface AuthResponse { accessToken:string; refreshToken:string; user:User; }
export interface Product { id:string; sku:string; barcode?:string; name:string; category:{id:string;name:string}; unitPrice:number; qtyInStock:number; minStockLevel:number; unit:string; warehouseLocation?:string; }
export interface Order { id:string; orderNumber:string; customer:Pick<User,'id'|'name'|'email'|'phone'>; status:OrderStatus; paymentStatus:PaymentStatus; totalAmount:number; deliveryAddress:string; createdAt:string; }
export interface Truck { id:string; truckCode:string; plateNumber:string; driver?:Pick<User,'id'|'name'|'phone'>; status:TruckStatus; fuelLevel?:number; lastLat?:number; lastLng?:number; }
export interface GpsPing { truckId:string; lat:number; lng:number; speed?:number; timestamp:string; }
export interface Delivery { id:string; orderId:string; driverId:string; deliveredAt?:string; photoUrl?:string; signatureUrl?:string; }
export interface ApiResponse<T> { success:boolean; data:T; message?:string; }
export interface PaginatedResponse<T> { data:T[]; total:number; page:number; limit:number; totalPages:number; }
