import { UserModel } from './user.model';

const userModel = new UserModel();

export class UserService {
  getAll(page: number, limit: number) {
    return userModel.findAll(page, limit);
  }

  getById(id: number) {
    const user = userModel.findById(id);
    if (!user) {
      throw new Error('User not found');
    }
    return user;
  }

  create(data: Parameters<UserModel['create']>[0]) {
    return userModel.create(data);
  }

  update(id: number, data: Parameters<UserModel['update']>[1]) {
    return userModel.update(id, data);
  }

  delete(id: number) {
    return userModel.delete(id);
  }
}
