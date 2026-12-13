export declare class CreateStaffNoticeDto {
    title: string;
    body: string;
    priority?: 'normal' | 'important';
    station_id?: number | null;
    pinned?: boolean;
    expires_on?: string | null;
    is_active?: boolean;
}
export declare class UpdateStaffNoticeDto {
    title?: string;
    body?: string;
    priority?: 'normal' | 'important';
    station_id?: number | null;
    pinned?: boolean;
    expires_on?: string | null;
    is_active?: boolean;
}
