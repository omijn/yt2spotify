import * as pulumi from "@pulumi/pulumi";
import * as gcp from "@pulumi/gcp";

export interface Info {
    mainProjectId: string;
    mainProjectNumber: string;
    defaultRegion: string;
}

export default class YT2Spotify extends pulumi.ComponentResource {
    constructor(info: Info, registryUrl: string, opts: pulumi.ComponentResourceOptions) {
        super("YT2Spotify", 'default', {}, opts);

        // secret for github personal access token for Google Cloud Build app to access my github repo.        
        const githubPatSecret = new gcp.secretmanager.Secret("github-pat-secret", {
            secretId: "github-pat-secret",
            replication: {
                auto: {}
            },
        }, { parent: this });

        const pulumiConfig = new pulumi.Config();

        // create secret version for github personal access token
        const githubPatSecretVersion = new gcp.secretmanager.SecretVersion("github-pat-secret-version", {
            secret: githubPatSecret.id,
            secretData: pulumiConfig.require("yt2spCloudBuildGhPat"),
        }, { parent: this });

        const githubConnection = new gcp.cloudbuildv2.Connection("yt2spotify-github-connection", {
            location: info.defaultRegion,
            name: "yt2spotify-github-connection",            
            githubConfig: {
                appInstallationId: 24524044,
                authorizerCredential: {
                    oauthTokenSecretVersion: githubPatSecretVersion.id,
                },
            },
        }, { parent: this });

        const yt2spotifyGithubRepo = new gcp.cloudbuildv2.Repository("yt2spotify-github-repo", {
            name: "yt2spotify",
            project: info.mainProjectId,
            remoteUri: "https://github.com/omijn/yt2spotify.git",
            parentConnection: githubConnection.id,
            location: info.defaultRegion,
        }, { parent: this });

        // The image registry itself is created by the base stack.
        const registryId = "yt2spotify";

        // create service account for ytm2spotify cloud run service
        const cloudRunSa = new gcp.serviceaccount.Account("yt2spotifyServiceAccount", {
            accountId: "yt2spotify",
            displayName: "YT2Spotify Cloud Run Service Account",
        }, { parent: this });

        const cloudBuildSa = new gcp.serviceaccount.Account("yt2spotify-cloud-build", {
            accountId: "yt2spotify-cloud-build",
            project: info.mainProjectId,
            displayName: "Cloud Build Service Account for yt2spotify",
        }, { parent: this });

        // Grant Cloud Build service account access to Artifact Registry
        const cloudBuildArtifactRegistryAccess = new gcp.artifactregistry.RepositoryIamMember("cloudBuildArtifactRegistryAccess", {
            location: info.defaultRegion,
            repository: registryId,
            role: "roles/artifactregistry.writer",
            member: cloudBuildSa.member,
        }, { parent: this });

        // Grant Cloud Build service account permission to act as Cloud Run service account
        const cloudBuildRunServiceAgentAccess = new gcp.serviceaccount.IAMMember("cloudBuildRunServiceAgentAccess", {
            serviceAccountId: cloudRunSa.id,
            role: "roles/iam.serviceAccountUser",
            member: cloudBuildSa.member,            
        }, { parent: this });

        // Grant Cloud Build service account permission to write logs
        const cloudBuildLogWriterAccess = new gcp.projects.IAMMember("cloudBuildLogWriterAccess", {
            project: info.mainProjectId,
            role: "roles/logging.logWriter",
            member: cloudBuildSa.member,
        }, { parent: this });

        const cloudBuildRunDeveloperAccess = new gcp.projects.IAMMember("cloudBuildRunDeveloperAccess", {
            project: info.mainProjectId,
            role: "roles/run.developer",
            member: cloudBuildSa.member,
        }, { parent: this });

        const secretIdTemplate = `projects/${info.mainProjectNumber}/secrets/`;
        const spotifyClientIdSecret = gcp.secretmanager.Secret.get("yt2spotify-secret-spotify-client-id", `${secretIdTemplate}SPOTIPY_CLIENT_ID`)
        const spotifyClientSecretSecret = gcp.secretmanager.Secret.get("yt2spotify-secret-spotify-client-secret", `${secretIdTemplate}SPOTIPY_CLIENT_SECRET`)
        const youtubeApiKeySecret = gcp.secretmanager.Secret.get("yt2spotify-secret-youtube-api-key", `${secretIdTemplate}YOUTUBE_API_KEY`)
        const ytmClientIdSecret = gcp.secretmanager.Secret.get("yt2spotify-secret-ytm-client-id", `${secretIdTemplate}YOUTUBE_MUSIC_CLIENT_ID`)
        const ytmClientSecretSecret = gcp.secretmanager.Secret.get("yt2spotify-secret-ytm-client-secret", `${secretIdTemplate}YOUTUBE_MUSIC_CLIENT_SECRET`)
        const ytmClientOauthJsonSecret = gcp.secretmanager.Secret.get("yt2spotify-secret-ytm-client-oauth-json", `${secretIdTemplate}YOUTUBE_MUSIC_OAUTH_JSON`)
        const ytmBrowserJsonSecret = gcp.secretmanager.Secret.get("yt2spotify-secret-ytm-browser-json", `${secretIdTemplate}YOUTUBE_MUSIC_BROWSER_JSON`)

        // Grant Cloud Build service account access to secrets
        const cbSpotifyClientIdSecretAccessor = new gcp.secretmanager.SecretIamMember("cb-spotifyClientIdSecretAccessor", {
            secretId: spotifyClientIdSecret.id,
            role: "roles/secretmanager.secretAccessor", 
            member: cloudBuildSa.member,
        }, { parent: this });

        const cbSpotifyClientSecretSecretAccessor = new gcp.secretmanager.SecretIamMember("cb-spotifyClientSecretSecretAccessor", {
            secretId: spotifyClientSecretSecret.id,
            role: "roles/secretmanager.secretAccessor",
            member: cloudBuildSa.member,
        }, { parent: this });

        const cbYoutubeApiKeySecretAccessor = new gcp.secretmanager.SecretIamMember("cb-youtubeApiKeySecretAccessor", {
            secretId: youtubeApiKeySecret.id,
            role: "roles/secretmanager.secretAccessor",
            member: cloudBuildSa.member,
        }, { parent: this });

        const cbYtmClientIdSecretAccessor = new gcp.secretmanager.SecretIamMember("cb-ytmClientIdSecretAccessor", {
            secretId: ytmClientIdSecret.id,
            role: "roles/secretmanager.secretAccessor",
            member: cloudBuildSa.member,
        }, { parent: this });

        const cbYtmClientSecretSecretAccessor = new gcp.secretmanager.SecretIamMember("cb-ytmClientSecretSecretAccessor", {
            secretId: ytmClientSecretSecret.id,
            role: "roles/secretmanager.secretAccessor",
            member: cloudBuildSa.member,
        }, { parent: this });

        const cbYtmClientOauthJsonSecretAccessor = new gcp.secretmanager.SecretIamMember("cb-ytmClientOauthJsonSecretAccessor", {
            secretId: ytmClientOauthJsonSecret.id,
            role: "roles/secretmanager.secretAccessor",
            member: cloudBuildSa.member,
        }, { parent: this });

        const cbYtmBrowserJsonSecretAccessor = new gcp.secretmanager.SecretIamMember("cb-ytmBrowserJsonSecretAccessor", {
            secretId: ytmBrowserJsonSecret.id,
            role: "roles/secretmanager.secretAccessor",
            member: cloudBuildSa.member,
        }, { parent: this });

        // Create Cloud Build trigger for automated deployments
        const buildTrigger = new gcp.cloudbuild.Trigger("yt2spotify-trigger", {
            location: info.defaultRegion,
            filename: "cloudbuild.yaml",
            repositoryEventConfig: {
                repository: yt2spotifyGithubRepo.id,
                push: {
                    branch: "^main$"
                }
            },
            substitutions: {
                _DEPLOY_REGION: info.defaultRegion,
                _AR_HOSTNAME: `${info.defaultRegion}-docker.pkg.dev`,
                _REPOSITORY: registryId,
                _SERVICE_NAME: "yt2spotify",
            },
            includedFiles: ["**"],
            serviceAccount: cloudBuildSa.name,
        }, { parent: this, dependsOn: [yt2spotifyGithubRepo, githubConnection] });                

        // Grant Cloud Run service account access to secrets
        const crSpotifyClientIdSecretAccessor = new gcp.secretmanager.SecretIamMember("cr-spotifyClientIdSecretAccessor", {
            secretId: spotifyClientIdSecret.id,
            role: "roles/secretmanager.secretAccessor",
            member: cloudRunSa.member,
        }, { parent: this });

        const crSpotifyClientSecretSecretAccessor = new gcp.secretmanager.SecretIamMember("cr-spotifyClientSecretSecretAccessor", {
            secretId: spotifyClientSecretSecret.id,
            role: "roles/secretmanager.secretAccessor",
            member: cloudRunSa.member,
        }, { parent: this });

        const crYoutubeApiKeySecretAccessor = new gcp.secretmanager.SecretIamMember("cr-youtubeApiKeySecretAccessor", {
            secretId: youtubeApiKeySecret.id,
            role: "roles/secretmanager.secretAccessor",
            member: cloudRunSa.member,
        }, { parent: this });        

        const crYtmClientIdSecretAccessor = new gcp.secretmanager.SecretIamMember("cr-ytmClientIdSecretAccessor", {
            secretId: ytmClientIdSecret.id,
            role: "roles/secretmanager.secretAccessor",
            member: cloudRunSa.member,
        }, { parent: this });

        const crYtmClientSecretSecretAccessor = new gcp.secretmanager.SecretIamMember("cr-ytmClientSecretSecretAccessor", {
            secretId: ytmClientSecretSecret.id,
            role: "roles/secretmanager.secretAccessor",
            member: cloudRunSa.member,
        }, { parent: this });

        const crYtmClientOauthJsonSecretAccessor = new gcp.secretmanager.SecretIamMember("cr-ytmClientOauthJsonSecretAccessor", {
            secretId: ytmClientOauthJsonSecret.id,
            role: "roles/secretmanager.secretAccessor",
            member: cloudRunSa.member,
        }, { parent: this });

        const crYtmBrowserJsonSecretAccessor = new gcp.secretmanager.SecretIamMember("cr-ytmBrowserJsonSecretAccessor", {
            secretId: ytmBrowserJsonSecret.id,
            role: "roles/secretmanager.secretAccessor",
            member: cloudRunSa.member,
        }, { parent: this });

        const service = new gcp.cloudrunv2.Service("yt2spotify", {
            name: "yt2spotify",
            deletionProtection: false,
            location: info.defaultRegion,
            ingress: "INGRESS_TRAFFIC_ALL",
            template: {
                serviceAccount: cloudRunSa.email,
                scaling: {                    
                    maxInstanceCount: 2,
                },
                maxInstanceRequestConcurrency: 30,
                containers: [{
                    name: "yt2spotify",
                    image: `${registryUrl}/yt2spotify:latest`,
                    resources: {
                        cpuIdle: true,                    
                        limits: {
                            cpu: "1",
                            memory: "512Mi",
                        }
                    },
                    envs: [
                        {
                            name: "SPOTIPY_CLIENT_ID",
                            valueSource: {
                                secretKeyRef: {
                                    secret: spotifyClientIdSecret.id,
                                    version: 'latest',
                                }
                            }
                        },
                        {
                            name: "SPOTIPY_CLIENT_SECRET",
                            valueSource: {
                                secretKeyRef: {
                                    secret: spotifyClientSecretSecret.id,
                                    version: 'latest',
                                }
                            }
                        },
                        {
                            name: "YOUTUBE_API_KEY",
                            valueSource: {
                                secretKeyRef: {
                                    secret: youtubeApiKeySecret.id,
                                    version: 'latest',
                                }
                            }
                        },
                        {
                            name: "YOUTUBE_MUSIC_CLIENT_ID",
                            valueSource: {
                                secretKeyRef: {
                                    secret: ytmClientIdSecret.id,
                                    version: 'latest',
                                }
                            }
                        },
                        {
                            name: "YOUTUBE_MUSIC_CLIENT_SECRET",
                            valueSource: {
                                secretKeyRef: {
                                    secret: ytmClientSecretSecret.id,
                                    version: 'latest',
                                }
                            }
                        },
                        {
                            name: "YOUTUBE_MUSIC_OAUTH_JSON",
                            valueSource: {
                                secretKeyRef: {
                                    secret: ytmClientOauthJsonSecret.id,
                                    version: 'latest',
                                }
                            }
                        },
                        {
                            name: "YOUTUBE_MUSIC_BROWSER_JSON",
                            valueSource: {
                                secretKeyRef: {
                                    secret: ytmBrowserJsonSecret.id,
                                    version: 'latest',
                                }
                            }
                        }
                    ],                    
                }],
            },
        }, { parent: this });

        new gcp.cloudrun.IamMember("ytm2spotify-allUsers", {
            location: service.location,
            project: service.project,
            service: service.name,
            role: "roles/run.invoker",
            member: "allUsers",
        });

    }
}