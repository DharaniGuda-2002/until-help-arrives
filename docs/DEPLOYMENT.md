# Deployment

> Status: **not deployed.** The container was built and tested locally. These steps have not been run on Google Cloud yet.

The backend runs on Google Cloud Run. The app works without it, but then it cannot show weather alerts, suggest a situation or update its guides.

Run these commands yourself on your own computer. **Never put a key in a command, a file in this repository, or a chat.**

## Before you start

- Check the two county codes in [backend/README.md](../backend/README.md#before-deploying).
- In the Claude Console, create a key only for this server. **Set a monthly spending limit.** This is the only limit that stops spending on suggestions. When it is reached, the app keeps working with its own rules and the full list.
- Check how long Claude keeps descriptions for the model you chose. The app and the [privacy policy](PRIVACY_POLICY.md) say "normally deleted within 30 days", with exceptions.
- Choose a contact address for the app that may be shared with the National Weather Service. Do not use a personal one.
- Check current prices for Cloud Run, Cloud Build, Artifact Registry and Secret Manager.

## 1. Google Cloud project

1. In the [Google Cloud console](https://console.cloud.google.com/), create a project and link a billing account.
2. Under **Billing**, **Budgets & alerts**, create a small monthly budget with email alerts. An alert does not stop spending.
3. Install the [gcloud command](https://cloud.google.com/sdk/docs/install), then sign in:

```bash
gcloud auth login
```

```bash
gcloud config set project YOUR_PROJECT_ID
```

## 2. One-time setup

Run everything from the repository folder. Set these again in each new terminal window:

```bash
export REGION=us-east1 SERVICE=until-help-arrives
export PROJECT=$(gcloud config get-value project)
export IMAGE=$REGION-docker.pkg.dev/$PROJECT/$SERVICE/backend
export ACCOUNT=$SERVICE@$PROJECT.iam.gserviceaccount.com
```

Turn on the services:

```bash
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com
```

**Turn off Google's own request logs before the first deployment.** They hold IP addresses, and this project promises not to log them:

```bash
gcloud logging sinks update _Default --add-exclusion='name=no-request-logs,filter=logName:"run.googleapis.com%2Frequests"'
```

Create a place for the container, and an account for the server that can do nothing but read its key:

```bash
gcloud artifacts repositories create $SERVICE --repository-format=docker --location=$REGION
```

```bash
gcloud iam service-accounts create $SERVICE
```

Save the Claude key. The first command waits for you to paste the key and press Enter. It shows nothing on screen:

```bash
read -rs CLAUDE_KEY
```

```bash
printf %s "$CLAUDE_KEY" | gcloud secrets create anthropic-api-key --data-file=- && unset CLAUDE_KEY
```

```bash
gcloud secrets add-iam-policy-binding anthropic-api-key --member="serviceAccount:$ACCOUNT" --role=roles/secretmanager.secretAccessor
```

`TAVILY_API_KEY` is not needed. The server never uses it.

## 3. Build and deploy

Deploy only from an up-to-date `main`, because the container includes the published guides.

```bash
git checkout main && git pull && export TAG=$(git rev-parse --short HEAD)
```

```bash
gcloud builds submit --config=backend/cloudbuild.yaml --substitutions=_IMAGE=$IMAGE:$TAG .
```

If this says that permission is denied, open **Cloud Build**, **Settings** in the console and check that its service account may write to Artifact Registry and logs.

Replace `CLAUDE_MODEL_ID` and the contact address, then run:

```bash
gcloud run deploy $SERVICE \
  --image=$IMAGE:$TAG \
  --region=$REGION \
  --service-account=$ACCOUNT \
  --set-secrets=ANTHROPIC_API_KEY=anthropic-api-key:latest \
  --set-env-vars="CLAUDE_MODEL=CLAUDE_MODEL_ID,NWS_USER_AGENT=until-help-arrives (CONTACT_ADDRESS)" \
  --max-instances=2 \
  --memory=512Mi \
  --timeout=60 \
  --allow-unauthenticated
```

- `--allow-unauthenticated` lets the app call the server without an account. Each address can ask for 10 suggestions a minute.
- `--max-instances=2` limits cost. Each copy counts requests separately, so the real limit can be twice as high.

## 4. Check it

```bash
export URL=$(gcloud run services describe $SERVICE --region=$REGION --format='value(status.url)')
```

These two are free. The first must answer `ok`. The second must show the version number in `mobile/assets/playbooks/release.json`:

```bash
curl "$URL/api/v1/health"
```

```bash
curl "$URL/api/v1/knowledge/manifest"
```

Compare this with weather.gov:

```bash
curl "$URL/api/v1/alerts?city=raleigh"
```

This one uses a small amount of paid Claude credit. Use made-up text only:

```bash
curl -H 'content-type: application/json' -d '{"description":"There is smoke in my kitchen","inputMethod":"text"}' "$URL/api/v1/emergency/interpret"
```

Then open **Logging** in the console. Check that there are no IP addresses and no description text.

## 5. Connect the app

Set `EXPO_PUBLIC_API_URL` in `mobile/.env` to the address in `$URL`, without a slash at the end. Build the app again and do part 8 of the [phone test](PHONE_TEST.md).

## Later

**New guides or code:** repeat step 3. For a new version, the deploy command needs only `--image` and `--region`.

**Go back to an earlier version:** list the versions, then send all requests to one that worked:

```bash
gcloud run revisions list --service=$SERVICE --region=$REGION
```

```bash
gcloud run services update-traffic $SERVICE --region=$REGION --to-revisions=REVISION_NAME=100
```

**Replace the key:** save the new one as in step 2, but with `gcloud secrets versions add anthropic-api-key --data-file=-`. Deploy again, then delete the old key in the Claude Console.

**Turn it off.** The app keeps working without it:

```bash
gcloud run services delete $SERVICE --region=$REGION
```
