import { AuthService } from './AuthService';
import { IUserRepository } from '../domain/IUserRepository';
import { PasswordHasher } from '../domain/PasswordHasher';
import { Usuario, Rol } from '@prisma/client';

describe('AuthService (Pruebas de Casos de Uso)', () => {
  let mockRepo: jest.Mocked<IUserRepository>;
  let authService: AuthService;

  const mockUser: Usuario = {
    id: 1,
    nombre: 'Admin Test',
    email: 'admin@test.com',
    pinCode: '1234',
    passwordHash: '',
    rol: Rol.ADMIN,
    activo: true,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  beforeEach(async () => {
    mockUser.passwordHash = await PasswordHasher.hash('Admin2026!');
    mockRepo = {
      findByEmail: jest.fn(),
      findByPin: jest.fn(),
      findById: jest.fn()
    };
    authService = new AuthService(mockRepo);
  });

  it('debe autenticar exitosamente por email y password', async () => {
    mockRepo.findByEmail.mockResolvedValue(mockUser);

    const result = await authService.loginWithEmail('admin@test.com', 'Admin2026!');

    expect(result.token).toBeDefined();
    expect(result.usuario.email).toBe('admin@test.com');
    expect(result.usuario.rol).toBe('ADMIN');
  });

  it('debe rechazar el login con clave incorrecta', async () => {
    mockRepo.findByEmail.mockResolvedValue(mockUser);

    await expect(
      authService.loginWithEmail('admin@test.com', 'ClaveIncorrecta')
    ).rejects.toThrow('Credenciales inválidas');
  });

  it('debe autenticar exitosamente por PIN rapido', async () => {
    mockRepo.findByPin.mockResolvedValue(mockUser);

    const result = await authService.loginWithPin('1234');

    expect(result.token).toBeDefined();
    expect(result.usuario.id).toBe(1);
  });

  it('debe rechazar PIN con formato invalido sin consultar la base de datos', async () => {
    await expect(authService.loginWithPin('abc')).rejects.toThrow();
    expect(mockRepo.findByPin).not.toHaveBeenCalled();
  });
});
