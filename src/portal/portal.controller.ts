import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post, Query, Request, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../auth/public.decorator';
import { MAX_ATTACHMENT_BYTES, MAX_PHOTO_BYTES, PortalService } from './portal.service';
import { TokenDenylistService } from '../auth/token-denylist.service';
import { PortalChangePasswordDto, PortalLeaveRequestDto, PortalLoginDto, PortalPunchDto } from './portal.dto';

/** Staff self check-in / check-out (the `checkin` web app). Tokens from /portal/login only work here. */
@Controller('portal')
export class PortalController {
  constructor(
    private readonly service: PortalService,
    private readonly denylist: TokenDenylistService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @HttpCode(200)
  @Post('login')
  login(@Body() dto: PortalLoginDto) {
    return this.service.login(dto.email, dto.password);
  }

  /** Revokes this token so it can't be reused (e.g. on a shared station phone). */
  @HttpCode(200)
  @Post('logout')
  logout(@Request() req) {
    if (req.user?.jti) this.denylist.revoke(req.user.jti, req.user.exp);
    return { message: 'Signed out' };
  }

  @Post('password')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  changePassword(@Body() dto: PortalChangePasswordDto, @Request() req) {
    return this.service.changePassword(req.user, dto.current_password, dto.new_password);
  }

  @Get('me')
  me(@Request() req) {
    return this.service.me(req.user);
  }

  /** ?month=YYYY-MM (default this month). */
  @Get('attendance')
  attendance(@Request() req, @Query('month') month?: string) {
    return this.service.attendance(req.user, month);
  }

  /** ?year=YYYY (default this year). */
  @Get('leaves')
  leaves(@Request() req, @Query('year') year?: string) {
    return this.service.leaves(req.user, year && /^\d{4}$/.test(year) ? Number(year) : undefined);
  }

  /** Multipart: leave_type_id, start_date, end_date, reason?, attachment? (PDF / photo). */
  @Post('leaves')
  @UseInterceptors(FileInterceptor('attachment', { limits: { fileSize: MAX_ATTACHMENT_BYTES, files: 1 } }))
  requestLeave(@UploadedFile() file: Express.Multer.File | undefined, @Body() dto: PortalLeaveRequestDto, @Request() req) {
    return this.service.requestLeave(req.user, dto, file);
  }

  @Get('leaves/:id/attachment')
  leaveAttachment(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.service.myLeaveAttachment(req.user, id);
  }

  @Get('notices')
  notices(@Request() req) {
    return this.service.noticeBoard(req.user);
  }

  @Post('notices/read-all')
  @HttpCode(200)
  readAllNotices(@Request() req) {
    return this.service.readAllNotices(req.user);
  }

  @Get('profile')
  profile(@Request() req) {
    return this.service.profile(req.user);
  }

  /** Multipart: photo (camera snapshot), latitude, longitude. */
  @HttpCode(200)
  @Post('check-in')
  @UseInterceptors(FileInterceptor('photo', { limits: { fileSize: MAX_PHOTO_BYTES, files: 1 } }))
  checkIn(@UploadedFile() photo: Express.Multer.File | undefined, @Body() dto: PortalPunchDto, @Request() req) {
    return this.service.checkIn(req.user, dto.latitude, dto.longitude, photo);
  }

  /** Multipart: photo (camera snapshot), latitude, longitude. */
  @HttpCode(200)
  @Post('check-out')
  @UseInterceptors(FileInterceptor('photo', { limits: { fileSize: MAX_PHOTO_BYTES, files: 1 } }))
  checkOut(@UploadedFile() photo: Express.Multer.File | undefined, @Body() dto: PortalPunchDto, @Request() req) {
    return this.service.checkOut(req.user, dto.latitude, dto.longitude, photo);
  }
}
