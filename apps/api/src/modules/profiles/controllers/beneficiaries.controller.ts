import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiData, ApiDataList } from '../../../common/swagger/api-envelope.decorator.js';
import { CurrentUser, Origin } from '../../identity/index.js';
import type { AuthenticatedUser, RequestOrigin } from '../../identity/index.js';
import { BeneficiaryDto, CreateBeneficiaryDto, UpdateBeneficiaryDto } from '../dto/beneficiary.dto.js';
import { BeneficiariesService } from '../services/beneficiaries.service.js';

@ApiTags('Beneficiaries')
@ApiBearerAuth()
@Controller('beneficiaries')
export class BeneficiariesController {
  constructor(private readonly beneficiaries: BeneficiariesService) {}

  @Get()
  @ApiOperation({ summary: 'List the people I care for' })
  @ApiDataList(BeneficiaryDto)
  list(@CurrentUser() user: AuthenticatedUser): Promise<BeneficiaryDto[]> {
    return this.beneficiaries.list(user);
  }

  @Post()
  @ApiOperation({
    summary: 'Add a person I care for',
    description: 'The creator can view, order, book and manage for this person.',
  })
  @ApiData(BeneficiaryDto, 201)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateBeneficiaryDto,
    @Origin() origin: RequestOrigin,
  ): Promise<BeneficiaryDto> {
    return this.beneficiaries.create(user, dto, origin);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a person I care for', description: 'Requires the VIEW scope.' })
  @ApiData(BeneficiaryDto)
  get(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string): Promise<BeneficiaryDto> {
    return this.beneficiaries.get(user, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: "Update a person's profile", description: 'Requires the MANAGE scope.' })
  @ApiData(BeneficiaryDto)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBeneficiaryDto,
    @Origin() origin: RequestOrigin,
  ): Promise<BeneficiaryDto> {
    return this.beneficiaries.update(user, id, dto, origin);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: "Delete a person's profile",
    description: 'Requires the MANAGE scope. Erases the name and date of birth for every caregiver.',
  })
  async delete(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Origin() origin: RequestOrigin,
  ): Promise<void> {
    await this.beneficiaries.delete(user, id, origin);
  }
}
