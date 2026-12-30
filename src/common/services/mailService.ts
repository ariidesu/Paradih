import { FastifyInstance } from "fastify";
import type { MailDoc } from "../models/Mail";
import { UserDoc } from "../models/User";

export function buildMailService(app: FastifyInstance) {
    const { User, Mail } = app.models;

    return {
        async getMails(user: UserDoc): Promise<MailDoc[]> {
            const mails = await Mail.find({
                $and: [
                    {
                        $or: [
                            { expireAt: { $exists: false } },
                            { expireAt: { $gt: new Date() } },
                        ],
                    },
                    {
                        $or: [
                            { broadcast: true },
                            { receipents: user._id },
                        ],
                    },
                ],
            });

            return mails.filter((mail) => !user.mailsDeleted.includes(mail.id));
        },

        async getUnreadMails(user: UserDoc): Promise<MailDoc[]> {
            const mails = await this.getMails(user);
            return mails.filter(mail => !user.mailsRead.includes(mail.id));
        },

        async getMailItems(user: UserDoc, mailId: string): Promise<{ type: string, count: number, id: string }[] | null> {
            const mail = (await this.getMails(user)).find((item) => item.id === mailId);
            if (!mail) {
                return null;
            }
            return mail.items;
        },

        async sendMail(sender: string, title: string, content: string, broadcast: boolean, receipents: string[], expireAt: Date, items: [{ type: string, count: number, id: string }] | [], links: [{ addr: string, text: string }] | []): Promise<MailDoc> {
            const result = await Mail.insertOne({
                sender,

                receipents: receipents,
                broadcast,

                title,
                content,

                time: new Date(),
                expireAt,
                items: items,
                link: links,
            });
            return result;
        },

        async hasReadMail(user: UserDoc, mailId: string) {
            return user.mailsRead.includes(mailId);
        },

        async hasClaimedMail(user: UserDoc, mailId: string) {
            return user.mailsClaimed.includes(mailId);
        },

        async readMail(user: UserDoc, mailId: string): Promise<MailDoc[]> {
            if (!user.mailsRead.includes(mailId)) {
                const result = await User.findByIdAndUpdate(
                    user._id,
                    { $addToSet: { mailsRead: mailId } },
                    { new: true }
                );
                
                if (result) {
                    user.mailsRead = result.mailsRead;
                }
            }

            return await this.getMails(user);
        },

        async claimMail(user: UserDoc, mailId: string): Promise<void> {
            const mail = (await this.getMails(user)).find((item) => item.id === mailId);
            if (!mail) {
                return;
            }

            if (!user.mailsClaimed.includes(mailId)) {
                const result = await User.findByIdAndUpdate(
                    user._id,
                    { $addToSet: { mailsClaimed: mailId } },
                    { new: true }
                );
                if (result) {
                    user.mailsClaimed = result.mailsClaimed;

                    const items = await this.getMailItems(
                        user,
                        mailId
                    );
                    if (items) {
                        for (const item of items) {
                            if (item.type == "background" || item.type == "title") {
                                const actualType = item.type == "background" ? "backgrounds" : "titles";
                                if (!user.owned[actualType].find((i) => i.id == item.id)) {
                                    await app.userService.addOwnedItem(
                                        user,
                                        item.type == "background" ? "backgrounds" : "titles",
                                        item.id
                                    );
                                }
                            } else if (item.type == "skin" && item.id) {
                                await app.userSaveService.setSave(user, `/skinunlock/${item.id}`, 1);
                            } else if (item.type == "ac" || item.type == "dp" || item.type == "navi") {
                                await app.userService.addEconomy(
                                    user,
                                    item.type,
                                    item.count
                                );
                            }
                        }
                    }
                }
            }
        },

        // Gameplay-related mails
        async gameplaySendStormyRageMail(user: UserDoc): Promise<void> {
            const existingMail = await Mail.findOne({
                sender: "The Storm",
                title: "The Key",
                receipents: user._id
            });

            if (!existingMail) {
                await app.mailService.sendMail(
                    "The Storm",
                    "The Key",
                    "Please save it properly.",
                    false,
                    [user.id],
                    new Date(Date.now() + 999999999),
                    [{ type: "background", count: 1, id: "BGEverlastingRain" }],
                    []
                );
            }
        }
    };
}
