# ==============================
# 1️⃣ STAGE BUILDER - Construction et compilation
# ==============================
FROM public.ecr.aws/lambda/nodejs:18 AS builder

# Définir le répertoire de travail dans l'image de construction
WORKDIR ${LAMBDA_TASK_ROOT}

# Copier les fichiers de configuration des dépendances
# On fait cela en premier pour tirer parti du cache Docker
COPY package*.json ./

# Installer toutes les dépendances (dev + prod) pour la phase de build
RUN npm install

# Copier tout le code source du projet
COPY . .

# Compiler le TypeScript vers JavaScript
# Cela va créer le dossier 'dist' avec les fichiers .js compilés
RUN npm run build --force

# ==============================
# 2️⃣ STAGE FINAL - Image de production optimisée
# ==============================
FROM public.ecr.aws/lambda/nodejs:18

# Définir le répertoire de travail dans l'image finale
WORKDIR ${LAMBDA_TASK_ROOT}

# Copier uniquement les fichiers de configuration des dépendances
COPY package*.json ./

# Installer SEULEMENT les dépendances de production
# Cela réduit significativement la taille de l'image finale
RUN npm install --omit=dev && npm cache clean --force

# Copier les fichiers JavaScript compilés depuis l'étape de build
# On ne copie que ce qui est nécessaire pour l'exécution
COPY --from=builder ${LAMBDA_TASK_ROOT}/dist/ ./

# Copier le fichier init.sql
COPY --from=builder ${LAMBDA_TASK_ROOT}/src/init.sql ./

# Optionnel: copier les fichiers de configuration d'environnement si nécessaires
COPY --from=builder ${LAMBDA_TASK_ROOT}/.env* ./

# Définir le point d'entrée de la fonction Lambda
# AWS Lambda va chercher la fonction 'handler' dans le fichier 'index.js'
CMD ["index.handler"]