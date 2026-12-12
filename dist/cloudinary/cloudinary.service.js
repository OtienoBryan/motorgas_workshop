"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CloudinaryService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const cloudinary_1 = require("cloudinary");
let CloudinaryService = class CloudinaryService {
    configService;
    constructor(configService) {
        this.configService = configService;
        cloudinary_1.v2.config({
            cloud_name: this.configService.get('CLOUDINARY_CLOUD_NAME'),
            api_key: this.configService.get('CLOUDINARY_API_KEY'),
            api_secret: this.configService.get('CLOUDINARY_API_SECRET'),
        });
    }
    async uploadImage(file, folder = 'staff') {
        try {
            const result = await new Promise((resolve, reject) => {
                cloudinary_1.v2.uploader.upload_stream({
                    resource_type: 'image',
                    folder: folder,
                    transformation: [
                        { width: 400, height: 400, crop: 'fill', gravity: 'face' },
                        { quality: 'auto' },
                        { format: 'auto' }
                    ]
                }, (error, result) => {
                    if (error)
                        reject(error);
                    else
                        resolve(result);
                }).end(file.buffer);
            });
            return {
                url: result.secure_url,
                public_id: result.public_id
            };
        }
        catch (error) {
            throw new Error(`Failed to upload image to Cloudinary: ${error.message}`);
        }
    }
    async deleteImage(publicId) {
        try {
            await cloudinary_1.v2.uploader.destroy(publicId);
        }
        catch (error) {
            throw new Error(`Failed to delete image from Cloudinary: ${error.message}`);
        }
    }
    async uploadFromBase64(base64Data, folder = 'staff') {
        try {
            const result = await cloudinary_1.v2.uploader.upload(base64Data, {
                folder: folder,
                transformation: [
                    { width: 400, height: 400, crop: 'fill', gravity: 'face' },
                    { quality: 'auto' },
                    { format: 'auto' }
                ]
            });
            return {
                url: result.secure_url,
                public_id: result.public_id
            };
        }
        catch (error) {
            throw new Error(`Failed to upload base64 image to Cloudinary: ${error.message}`);
        }
    }
    async uploadAttendancePhoto(file, folder) {
        const result = await new Promise((resolve, reject) => {
            cloudinary_1.v2.uploader
                .upload_stream({ resource_type: 'image', folder }, (error, res) => (error || !res ? reject(error ?? new Error('Empty upload response')) : resolve(res)))
                .end(file.buffer);
        });
        return { url: result.secure_url, public_id: result.public_id };
    }
    async uploadPrivateFile(file, folder) {
        const result = await new Promise((resolve, reject) => {
            cloudinary_1.v2.uploader
                .upload_stream({ resource_type: 'raw', type: 'authenticated', folder }, (error, res) => error || !res ? reject(error ?? new Error('Empty upload response')) : resolve(res))
                .end(file.buffer);
        });
        return { public_id: result.public_id };
    }
    async deletePrivateFile(publicId) {
        await cloudinary_1.v2.uploader.destroy(publicId, { resource_type: 'raw', type: 'authenticated', invalidate: true });
    }
    privateDownloadUrl(publicId, opts = {}) {
        return cloudinary_1.v2.utils.private_download_url(publicId, '', {
            resource_type: 'raw',
            type: 'authenticated',
            expires_at: Math.floor(Date.now() / 1000) + (opts.ttlSeconds ?? 300),
            attachment: opts.attachment ?? false,
        });
    }
};
exports.CloudinaryService = CloudinaryService;
exports.CloudinaryService = CloudinaryService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], CloudinaryService);
//# sourceMappingURL=cloudinary.service.js.map