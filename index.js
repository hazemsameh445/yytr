require('dotenv').config();
const { 
    Client, 
    GatewayIntentBits,
    REST,
    Routes,
    SlashCommandBuilder,
    EmbedBuilder, 
    ActionRowBuilder, 
    StringSelectMenuBuilder, 
    ButtonBuilder, 
    ButtonStyle, 
    ModalBuilder, 
    TextInputBuilder, 
    TextInputStyle 
} = require('discord.js');

const client = new Client({
    intents: [GatewayIntentBits.Guilds]
});

// ================= DATA =================
let categories = {
    shahid: [
        { name: "اشتراك شاهد موبايل", desc: "Mobile (تفعيل رسمي وآمن)", price: "14.99 ريال" },
        { name: "اشتراك شاهد شهر", desc: "Shahid Monthly (جميع الباقات)", price: "24.99 ريال" },
        { name: "اشتراك شاهد سنة", desc: "Shahid Yearly (أوفر خيار)", price: "189.99 ريال" }
    ],
    osn: [
        { name: "اشتراك OSN+ شهر", desc: "(تفعيل رسمي)", price: "19.99 ريال" },
        { name: "اشتراك OSN+ سنة", desc: "(الخيار الأوفر)", price: "189.99 ريال" }
    ],
    canva: [
        { name: "كانفا برو / بيزنس", desc: "شهر | تفعيل رسمي وضمان كامل", price: "9.99 ريال" }
    ],
    spotify: [
        { name: "سبوتيفاي بريميوم", desc: "3 شهور | حساب خاص وضمان", price: "9.99 ريال" }
    ],
    youtube: [
        { name: "يوتيوب بريميوم", desc: "شهرين | ضمان كامل", price: "9.99 ريال" }
    ],
    gemini: [
        { name: "Google One AI Premium", desc: "جيمناي برو", price: "9.99 ريال" }
    ],
    discord: [
        { name: "نيترو قيمنق", desc: "Gaming (تفعيل رسمي)", price: "29.99 ريال" },
        { name: "نيترو عادي", desc: "Basic", price: "14.99 ريال" },
        { name: "Red Dragon", desc: "باكيج التنين الأحمر", price: "39.99 ريال" },
        { name: "Nevermore", desc: "حزمة كاملة", price: "19.99 ريال" },
        { name: "Yuji Itadori", desc: "Black Flash", price: "19.99 ريال" },
        { name: "14 Boost", desc: "شحن بوست", price: "29.99 ريال" }
    ]
};

// ================= SLASH =================
const commands = [
    "shahid","osn","canva","spotify","youtube","gemini","discord","ownerproducts"
].map(name =>
    new SlashCommandBuilder()
        .setName(name)
        .setDescription("ارسال بانل " + name)
).map(c => c.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

// ================= READY =================
client.once('ready', async () => {
    console.log(`✅ ${client.user.tag}`);

    await rest.put(
        Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
        { body: commands }
    );
});

// ================= PERMISSION =================
function isOwner(i) {
    return (
        i.user.id === process.env.OWNER_ID ||
        i.member.roles.cache.has(process.env.OWNER_ROLE_ID)
    );
}

// ================= PANEL FUNCTION =================
function createPanel(categoryName) {

    const embed = new EmbedBuilder()
        .setTitle("📦 المنتجات")
        .setDescription("اختر الباقة لعرض التفاصيل");

    const menu = new StringSelectMenuBuilder()
        .setCustomId("select_" + categoryName)
        .setPlaceholder("اختار الباقة");

    categories[categoryName].forEach((p, i) => {
        menu.addOptions({
            label: p.name,
            description: p.desc,
            value: i.toString()
        });
    });

    menu.addOptions({
        label: "🔄 ريسيت",
        value: "reset"
    });

    return [embed, new ActionRowBuilder().addComponents(menu)];
}

// ================= EVENTS =================
client.on('interactionCreate', async i => {

    // ===== SLASH =====
    if (i.isChatInputCommand()) {

        if (categories[i.commandName]) {
            const [embed, row] = createPanel(i.commandName);
            return i.reply({ embeds: [embed], components: [row] });
        }

        if (i.commandName === "ownerproducts") {

            if (!isOwner(i)) return i.reply({ content: "❌ مفيش صلاحية", ephemeral: true });

            const menu = new StringSelectMenuBuilder()
                .setCustomId("owner_select_category")
                .setPlaceholder("اختار الكاتيجوري")
                .addOptions(
                    Object.keys(categories).map(c => ({
                        label: c,
                        value: c
                    }))
                );

            return i.reply({
                content: "لوحة التحكم",
                components: [new ActionRowBuilder().addComponents(menu)],
                ephemeral: true
            });
        }
    }

    // ===== SELECT MENU =====
    if (i.isStringSelectMenu()) {

        // عرض المنتجات
        if (i.customId.startsWith("select_")) {

            const cat = i.customId.replace("select_", "");

            if (i.values[0] === "reset") {
                return i.reply({
                    content: "✅ تم عمل ريسيت، اختر من جديد",
                    ephemeral: true
                });
            }

            const item = categories[cat][i.values[0]];

            return i.reply({
                content: `📦 ${item.name}\n${item.desc}\n💰 السعر: ${item.price}`,
                ephemeral: true
            });
        }

        // OWNER CATEGORY
        if (i.customId === "owner_select_category") {

            const cat = i.values[0];

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId("add_"+cat).setLabel("إضافة").setStyle(ButtonStyle.Success),
                new ButtonBuilder().setCustomId("delete_"+cat).setLabel("حذف").setStyle(ButtonStyle.Danger),
                new ButtonBuilder().setCustomId("edit_"+cat).setLabel("تعديل").setStyle(ButtonStyle.Primary)
            );

            return i.update({ content: `تعديل ${cat}`, components: [row] });
        }
    }

    // ===== BUTTONS =====
    if (i.isButton()) {

        if (!isOwner(i)) return i.reply({ content: "❌", ephemeral: true });

        const [action, cat] = i.customId.split("_");

        if (action === "add") {

            const modal = new ModalBuilder()
                .setCustomId("addModal_"+cat)
                .setTitle("إضافة باقة");

            modal.addComponents(
                new ActionRowBuilder().addComponents(
                    new TextInputBuilder().setCustomId("name").setLabel("الاسم").setStyle(TextInputStyle.Short)
                ),
                new ActionRowBuilder().addComponents(
                    new TextInputBuilder().setCustomId("desc").setLabel("الوصف").setStyle(TextInputStyle.Short)
                ),
                new ActionRowBuilder().addComponents(
                    new TextInputBuilder().setCustomId("price").setLabel("السعر").setStyle(TextInputStyle.Short)
                )
            );

            return i.showModal(modal);
        }

        if (action === "delete") {
            categories[cat].pop();
            return i.reply({ content: "✅ تم الحذف", ephemeral: true });
        }

        if (action === "edit") {

            const menu = new StringSelectMenuBuilder()
                .setCustomId("edit_select_"+cat)
                .addOptions(
                    categories[cat].map((p,i)=>({
                        label:p.name,
                        value:i.toString()
                    }))
                );

            return i.reply({
                content:"اختار للتعديل",
                components:[new ActionRowBuilder().addComponents(menu)],
                ephemeral:true
            });
        }
    }

    // ===== EDIT SELECT =====
    if (i.isStringSelectMenu() && i.customId.startsWith("edit_select_")) {

        const cat = i.customId.replace("edit_select_", "");
        const index = i.values[0];

        const modal = new ModalBuilder()
            .setCustomId(`editModal_${cat}_${index}`)
            .setTitle("تعديل");

        modal.addComponents(
            new ActionRowBuilder().addComponents(
                new TextInputBuilder().setCustomId("name").setLabel("الاسم").setStyle(TextInputStyle.Short)
            ),
            new ActionRowBuilder().addComponents(
                new TextInputBuilder().setCustomId("desc").setLabel("الوصف").setStyle(TextInputStyle.Short)
            ),
            new ActionRowBuilder().addComponents(
                new TextInputBuilder().setCustomId("price").setLabel("السعر").setStyle(TextInputStyle.Short)
            )
        );

        return i.showModal(modal);
    }

    // ===== MODAL =====
    if (i.isModalSubmit()) {

        if (!isOwner(i)) return;

        if (i.customId.startsWith("addModal_")) {

            const cat = i.customId.replace("addModal_", "");

            categories[cat].push({
                name: i.fields.getTextInputValue("name"),
                desc: i.fields.getTextInputValue("desc"),
                price: i.fields.getTextInputValue("price")
            });

            return i.reply({ content:"✅ تم الإضافة", ephemeral:true });
        }

        if (i.customId.startsWith("editModal_")) {

            const [_,cat,index] = i.customId.split("_");

            categories[cat][index] = {
                name: i.fields.getTextInputValue("name"),
                desc: i.fields.getTextInputValue("desc"),
                price: i.fields.getTextInputValue("price")
            };

            return i.reply({ content:"✅ تم التعديل", ephemeral:true });
        }
    }

});

client.login(process.env.TOKEN);