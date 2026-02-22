// eslint.config.js — ESLint v9 flat config (no external plugins required)
module.exports = [
    {
        files: ['**/*.js'],
        ignores: ['node_modules/**', 'coverage/**', 'dist/**'],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'commonjs',
            globals: {
                process: 'readonly',
                console: 'readonly',
                module: 'writable',
                exports: 'writable',
                require: 'readonly',
                __dirname: 'readonly',
                __filename: 'readonly',
            },
        },
        rules: {
            // Catch common mistakes
            'no-unused-vars': ['warn', { argsIgnorePattern: '^_|next' }],
            'no-undef': 'error',
            'no-duplicate-case': 'error',

            // Code quality
            'eqeqeq': ['error', 'always'],
            'no-var': 'error',
            'prefer-const': 'warn',

            // Async safety
            'no-async-promise-executor': 'error',
        },
    },
];
