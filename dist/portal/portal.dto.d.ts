export declare class PortalLoginDto {
    employee_no: string;
    password: string;
}
export declare class PortalChangePasswordDto {
    current_password: string;
    new_password: string;
}
export declare class PortalLeaveRequestDto {
    leave_type_id: number;
    start_date: string;
    end_date: string;
    reason?: string;
}
export declare class PortalPunchDto {
    latitude: number;
    longitude: number;
}
