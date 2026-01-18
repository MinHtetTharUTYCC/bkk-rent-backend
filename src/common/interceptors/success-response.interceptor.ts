// import {
//     CallHandler,
//     ExecutionContext,
//     Injectable,
//     NestInterceptor,
// } from '@nestjs/common';
// import { Observable } from 'rxjs';
// import { map } from 'rxjs/operators';
// import { successResponse } from '../responses/api-response';

// @Injectable()
// export class SuccessResponseInterceptor implements NestInterceptor {
//     intercept(_: ExecutionContext, next: CallHandler): Observable<any> {
//         return next.handle().pipe(
//             map((data) => {
//                 //if already standard response, leave it
//                 if (data?.success !== undefined) return data;

//                 //wrap raw data in standard success response
//                 return successResponse(data);
//             }),
//         );
//     }
// }