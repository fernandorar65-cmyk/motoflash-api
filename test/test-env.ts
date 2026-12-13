process.env.DB_TYPE = 'sqlite';
process.env.DB_SQLITE_PATH = ':memory:';
process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-jwt-secret';