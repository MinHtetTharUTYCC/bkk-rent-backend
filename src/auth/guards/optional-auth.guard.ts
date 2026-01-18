import { CanActivate, ExecutionContext, Injectable, Logger, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { Request } from "express";

@Injectable()
export class OptionalAuthGuard implements CanActivate {
    private logger: Logger = new Logger(OptionalAuthGuard.name);

    constructor(
        private jwtService: JwtService,
        private configService: ConfigService,
    ) { };

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest();
        const token = this.extractTokenFromHeader(request);

        if (!token) {
            request.user = null;
            return true;
        }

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
        } catch (error: unknown) {
            request.user = null;
            this.logger.error("Jwt verify error", error instanceof Error ? error.message : error)
        }
        return true;
    }

    private extractTokenFromHeader(request: Request): string | undefined {
        const [type, token] = request.headers.authorization?.split(' ') ?? [];

        return type === 'Bearer' ? token : undefined;
    }

}