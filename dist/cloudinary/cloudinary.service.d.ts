import { ConfigService } from '@nestjs/config';
export declare class CloudinaryService {
    private configService;
    constructor(configService: ConfigService);
    uploadImage(file: Express.Multer.File, folder?: string): Promise<{
        url: string;
        public_id: string;
    }>;
    deleteImage(publicId: string): Promise<void>;
    uploadFromBase64(base64Data: string, folder?: string): Promise<{
        url: string;
        public_id: string;
    }>;
    uploadAttendancePhoto(file: Express.Multer.File, folder: string): Promise<{
        url: string;
        public_id: string;
    }>;
    uploadPrivateFile(file: Express.Multer.File, folder: string): Promise<{
        public_id: string;
    }>;
    deletePrivateFile(publicId: string): Promise<void>;
    privateDownloadUrl(publicId: string, opts?: {
        ttlSeconds?: number;
        attachment?: boolean;
    }): string;
}
