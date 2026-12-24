import * as pulumi from "@pulumi/pulumi";
import YT2Spotify, { Info } from "./src/yt2spotify";

export = async () => {
    const baseStack = new pulumi.StackReference(`omijn/base/${pulumi.getStack()}`);
    const info = (await baseStack.getOutputDetails("info")).value as Info;
    const registries = (await baseStack.getOutputDetails("registries")).value as { yt2spotify: string };

    new YT2Spotify(info, registries.yt2spotify, {});
}
