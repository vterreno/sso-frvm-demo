# SSO FRVM - Login de prueba

Cliente mínimo para probar el flujo OAuth documentado en [sso-frvm](https://github.com/ignamosconi/sso-frvm).

## Repos relacionados

- [sso-frvm](https://github.com/ignamosconi/sso-frvm) - servidor OAuth
- [sso-frvm-admin](https://github.com/ignamosconi/sso-frvm-admin) - panel de administración

## Requisitos

1. SSO corriendo en `http://localhost:3000`
2. Un cliente OAuth registrado con redirect URI `http://localhost:4000/callback`

## Setup

```bash
cp .env.example .env
# Completá CLIENT_ID y CLIENT_SECRET

npm install
npm start
```

Abrí [http://localhost:4000](http://localhost:4000) y usá **Iniciar sesión con SSO**.

### Registrar el cliente (local)

Con el admin seeder (`admin` / la password de `.env` del SSO):

```bash
# 1. Login admin
TOKEN=$(curl -s -X POST http://localhost:3000/admin/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"TU_PASSWORD"}' | jq -r .access_token)

# 2. Crear cliente
curl -s -X POST http://localhost:3000/admin/clients \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"clientName":"SSO Test App","redirectUris":["http://localhost:4000/callback"]}'
```

Copiá `id` → `CLIENT_ID` y `clientSecret` → `CLIENT_SECRET` en `.env`.
