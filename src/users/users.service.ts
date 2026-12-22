import {Injectable,ConflictException,BadRequestException} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { CreateUserDto } from './dto/create-user.dto.js';
import { User } from './entities/user.entity.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
  ) {}

  async register(createUserDto: CreateUserDto) {
    const email = createUserDto.email.trim().toLowerCase();
    const username = createUserDto.username.trim().toLowerCase();

    const existingUser = await this.userModel.findOne({
      $or: [{ email }, { username }],
    });

    if (existingUser) {
      throw new ConflictException(
        'Email or username already exists',
      );
    }

    if (Buffer.byteLength(createUserDto.password, 'utf8') > 72) {
      throw new BadRequestException('Password is too long');
    }

    const hashedPassword = await bcrypt.hash(
      createUserDto.password,
      10,
    );

    try {
      const newUser = await this.userModel.create({
        ...createUserDto,
        email,
        username,
        password: hashedPassword,
      });

      return {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        username: newUser.username,
        phoneNumber: newUser.phoneNumber,
        profilePicture: newUser.profilePicture,
        role: newUser.role,
      };
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException(
          'Email or username already exists',
        );
      }

      throw error;
    }
  }
}