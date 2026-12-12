export declare class JwtService {
    private readonly secretKey;
    private readonly expiresIn;
    private static requireSecret;
    generateToken(payload: any, opts?: {
        expiresIn?: string;
    }): string;
    verifyToken(token: string): any;
    decodeToken(token: string): any;
    isTokenExpired(token: string): boolean;
}
