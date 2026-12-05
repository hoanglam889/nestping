import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/** Guard đọc token từ header `Authorization: Bearer <token>` */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
