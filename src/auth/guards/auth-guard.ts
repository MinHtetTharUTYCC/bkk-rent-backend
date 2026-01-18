import { CanActivate, ExecutionContext, Injectable, Logger, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { Request } from "express";

@Injectable()
export class AuthGuard implements CanActivate {
    private logger: Logger = new Logger(AuthGuard.name);

    constructor(
        private jwtService: JwtService,
        private configService: ConfigService,
    ) { };

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest();
        const token = this.extractTokenFromHeader(request);

        if (!token) throw new UnauthorizedException("Token required")

        try {
            const payload = await this.jwtService.verifyAsync(token,
                { secret: this.configService.get<string>('JWT_ACCCESS_SECRET') }
            );

            request.user = {
                sub: payload.sub,
                email: payload.email,
                name: payload.name,
                role: payload.role,
            };

            return true;
        } catch (error) {
            this.logger.error("Invalid token", error instanceof Error ? error.message : error)
            throw new UnauthorizedException("Invalid token");
        }
    }

    private extractTokenFromHeader(request: Request): string | undefined {
        const [type, token] = request.headers.authorization?.split(' ') ?? [];

        return type === 'Bearer' ? token : undefined;
    }

}