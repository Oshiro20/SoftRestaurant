# language: es
Característica: Autenticación de Usuarios (JWT y PIN Rápido)
  Como personal del restaurante (Admin, Mozo, Cocinero, Cajero)
  Quiero autenticarme en el sistema mediante contraseña o PIN numérico
  Para acceder a las funcionalidades según mi rol con seguridad y rapidez.

  Escenario: Login exitoso con correo y contraseña
    Dado que existe un usuario con correo "admin@softrestaurant.com" y contraseña "Admin2026!"
    Cuando solicito iniciar sesión con correo "admin@softrestaurant.com" y contraseña "Admin2026!"
    Entonces la respuesta debe tener un código de estado 200
    Y la respuesta debe incluir un token JWT válido
    Y el perfil devuelto debe indicar el rol "ADMIN".

  Escenario: Login fallido por contraseña incorrecta
    Dado que existe un usuario con correo "admin@softrestaurant.com" y contraseña "Admin2026!"
    Cuando solicito iniciar sesión con correo "admin@softrestaurant.com" y contraseña "ClaveErronea"
    Entonces la respuesta debe tener un código de estado 401
    Y el mensaje de error debe ser "Credenciales inválidas".

  Escenario: Login rápido exitoso con PIN de 4 dígitos para Mozo en tablet
    Dado que existe un usuario mozo "Juan Perez" con el PIN "1234"
    Cuando solicito inicio de sesión rápido con el PIN "1234"
    Entonces la respuesta debe tener un código de estado 200
    Y la respuesta debe incluir un token JWT temporal
    Y el rol asignado debe ser "MOZO".

  Escenario: Rechazo de inicio de sesión con PIN no registrado
    Cuando solicito inicio de sesión rápido con el PIN "9999"
    Entonces la respuesta debe tener un código de estado 401
    Y el mensaje de error debe ser "PIN no registrado o usuario inactivo".
