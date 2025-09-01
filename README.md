# Multi-Lambda + Step Functions (Express)

## Dossiers
- `shared/` : code partagé (DB + types)
- `functions/{create,get,update,delete}/` : une Lambda par dossier
- `step-functions/state-machine.express.json` : définition de la machine d’états

## Build & Push (exemple)
```bash
aws ecr get-login-password --region <REGION> | docker login --username AWS --password-stdin <ACCOUNT>.dkr.ecr.<REGION>.amazonaws.com

docker build -f functions/create/Dockerfile -t <ACCOUNT>.dkr.ecr.<REGION>.amazonaws.com/create-lambda:latest .
docker push <ACCOUNT>.dkr.ecr.<REGION>.amazonaws.com/create-lambda:latest
# idem pour get/update/delete
```
Crée les Lambdas (image conteneur) depuis la console, récupère les ARN, remplace dans `state-machine.express.json`.

## API Gateway (HTTP API → Step Functions sync)
- Intégration : AWS Service → Step Functions → StartSyncExecution.
- Input mapping : body JSON passé en `input`.
- Méthode POST `/orchestrate`.
Exemple d’appel :
```bash
curl -X POST https://<id>.execute-api.<REGION>.amazonaws.com/orchestrate  -H 'Content-Type: application/json'  -d '{"user":{"id":"u1","name":"Jane","email":"jane@ex.com"}}'
```
