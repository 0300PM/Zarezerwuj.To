Migracje generuje się lokalnie, na działającej bazie MySQL:

    npm run build
    npx typeorm migration:generate src/database/migrations/InitialSchema -d dist/database/data-source.js -o

Uruchomienie migracji: `npm run migrate`.
