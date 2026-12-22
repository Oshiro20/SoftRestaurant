import { PasswordHasher } from './PasswordHasher';

describe('PasswordHasher', () => {
  it('debe encriptar una contrasena correctamente', async () => {
    const raw = 'Admin2026!';
    const hashed = await PasswordHasher.hash(raw);

    expect(hashed).not.toBe(raw);
    expect(hashed.length).toBeGreaterThan(20);
  });

  it('debe comparar contrasenas correctamente', async () => {
    const raw = 'Admin2026!';
    const hashed = await PasswordHasher.hash(raw);

    const matchTrue = await PasswordHasher.compare('Admin2026!', hashed);
    const matchFalse = await PasswordHasher.compare('PasswordIncorrecta', hashed);

    expect(matchTrue).toBe(true);
    expect(matchFalse).toBe(false);
  });
});
