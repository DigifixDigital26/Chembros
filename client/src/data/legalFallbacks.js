export const LEGAL_FALLBACKS = {
  privacyPolicy: {
    en: `1. Information We Collect
When you submit a Contact or Request a Quote form, we collect only the details you provide: your name, company name (optional), business email, country, phone number (optional), service category, product or structure details, CAS number (optional), quantity, target purity (optional), project notes, NDA request, privacy consent, language choice, and any file you attach (PDF, DOC, DOCX, JPG, PNG, WEBP, ChemDraw .cdx/.cdxml, MOL .mol, or SDF .sdf up to 10 MB).

2. How We Use Your Information
We use your information only to answer your inquiry, review synthesis or product requests, manage communication, and keep the website secure. We never sell or rent your data, and we do not send automated marketing emails.

3. Confidential Technical Information & NDA
Chemical structures, synthetic routes, CAS numbers, and attached files are treated as confidential. You can request a mutual Non-Disclosure Agreement (NDA) directly in the quote form before sharing sensitive details.

4. Data Storage & Security
Inquiry records are stored in our Supabase PostgreSQL database. Uploaded attachments are stored in private, non-public server storage with randomized filenames and strict admin-only access. All traffic uses HTTPS/TLS encryption, input validation, and rate limiting.

5. Cookies & Local Storage
We do not use advertising trackers or third-party analytics. Public visitors receive no tracking cookies. Browser local storage only remembers your language choice ("chembros_lang"). The admin portal uses strictly necessary HttpOnly authentication and CSRF cookies for signed-in administrators.

6. Data Retention & Your Rights (DPDP Act, 2023 & Rules, 2025)
We keep inquiry records and files only as long as needed to handle your request or until you ask us to delete them. Under the Digital Personal Data Protection Act, 2023 (DPDP Act, 2023) and Rules, 2025, you may request access, correction, or deletion of your data, or withdraw consent at any time.

7. Contact Us About Privacy
To request an NDA, update your data, or request deletion, please contact us with your name, email, and inquiry reference number:
- Email: enquiry@chembrospharma.com
- Phone: +91 99716 29176
- Address: Plot No - 91/4, Sector 87, Faridabad, Haryana - 121002, India`,
    fr: `1. Données Collectées via nos Formulaires de Demande
Lorsque vous soumettez un formulaire de contact ou de demande de devis sur le site Chembros Pharma, nous collectons les informations que vous fournissez : nom complet, nom de l'entreprise (optionnel), adresse e-mail professionnelle, pays, numéro de téléphone (optionnel), objet, référence produit ou exigences de synthèse, quantité souhaitée, message, langue sélectionnée, consentement explicite et toute pièce jointe téléversée (PDF, DOC, DOCX, JPG, PNG, WEBP, ChemDraw .cdx/.cdxml, MOL .mol ou SDF .sdf jusqu'à 10 Mo).

2. Stockage des Données
Les demandes soumises sont enregistrées dans notre base de données cloud Supabase PostgreSQL. Les pièces jointes éventuelles sont conservées dans un espace restreint non public sur le serveur, accessible uniquement aux administrateurs autorisés de Chembros Pharma.

3. Finalité et Utilisation
Ces données sont collectées et utilisées exclusivement pour étudier votre demande scientifique ou commerciale et vous répondre directement. Nous ne vendons aucune donnée et n'envoyons aucun message marketing automatisé.

4. Cookies, Stockage Local et Absence de Traceurs
Ce site n'utilise ni Google Analytics, ni Meta Pixel, ni traceurs publicitaires ou d'audience. Le stockage local du navigateur conserve uniquement votre préférence de langue (« chembros_lang »). L'espace d'administration privé utilise uniquement des cookies techniques strictement nécessaires pour la session authentifiée et la protection CSRF.

5. Sécurité des Données
Chembros Pharma met en œuvre le chiffrement HTTPS/TLS en transit, une authentification et autorisation côté serveur pour les administrateurs, la validation et l'assainissement des entrées, la limitation du débit des requêtes et l'isolation des pièces jointes.

6. Conservation et Suppression
Les demandes et pièces jointes sont conservées uniquement pendant la durée raisonnablement nécessaire au traitement de votre demande et aux échanges associés, ou jusqu'à leur suppression par un administrateur autorisé ou sur demande.

7. Droits des Personnes et Droit Applicable
Conformément à la législation indienne applicable en matière de protection des données, notamment le Digital Personal Data Protection Act, 2023 (DPDP Act, 2023) et ses textes d'application en vigueur, vous pouvez demander l'accès, la rectification ou la suppression de vos données soumises via nos formulaires.

8. Contact Confidentialité
Pour toute question ou demande de rectification/suppression :
- E-mail : enquiry@chembrospharma.com
- Téléphone : +91 99716 29176
- Adresse : Plot No - 91/4, Sector 87, Faridabad, Haryana - 121002, Inde`,
    zh: `1. 通过咨询表单收集的信息
当您在 Chembros Pharma 网站提交“联系我们”或“申请报价”表单时，我们会收集您主动填写的联系与项目信息：姓名、公司名称（选填）、企业邮箱、国家/地区、联系电话（选填）、主题、产品参考编号或定制合成要求、需求数量、项目说明、留言内容、明确隐私同意确认、界面语言及您自愿上传的附件（PDF、DOC、DOCX、JPG、PNG、WEBP、ChemDraw .cdx/.cdxml、MOL .mol 或 SDF .sdf，上限 10 MB）。

2. 数据存储方式
提交的咨询记录存储在我们的 Supabase PostgreSQL 云数据库中。随报价表单上传的附件存储在服务器非公开受限存储空间中，仅限经过身份验证的 Chembros Pharma 管理员访问。

3. 收集目的与使用范围
收集上述信息仅用于评估您的科研或商务需求、核实产品或定制合成可行性，并由 Chembros Pharma 工作人员直接回复您的咨询。我们不出售个人数据，不开展自动化营销邮件发送，也不进行访客行为追踪。

4. Cookie、本地存储及无追踪声明
本网站不使用 Google Analytics、Meta Pixel 或任何第三方广告/访问统计追踪器，也不向公众访客设置追踪 Cookie。浏览器本地存储仅用于保存界面语言偏好（chembros_lang）；管理后台仅在管理员登录时使用维持安全会话与 CSRF 防护所必需的 HttpOnly Cookie。

5. 数据安全措施
我们采用传输层 HTTPS/TLS 加密、服务器端管理员身份认证与权限控制、输入校验与过滤、上传文件格式校验、接口限流以及私有附件隔离措施保护您的咨询信息。

6. 数据保留与删除
咨询记录及相关附件仅在回应您的请求及开展必要业务沟通的合理期限内保留，授权管理员亦可通过管理后台或应您的请求予以永久删除。

7. 您的权利与适用法律
根据适用的印度数据保护法律（包括现行《2023年数字个人数据保护法》Digital Personal Data Protection Act, 2023 及其配套规则），您有权请求查阅、更正或删除您通过咨询表单提交的个人信息。

8. 隐私事务联系方式
如需更正、删除咨询记录或咨询隐私问题，请携带您的姓名及提交邮箱或咨询编号联系我们：
- 邮箱：enquiry@chembrospharma.com
- 电话：+91 99716 29176
- 地址：Plot No - 91/4, Sector 87, Faridabad, Haryana - 121002, India`
  },
  terms: {
    en: `1. Website Use
By using the Chembros Pharma website, you agree to these Terms & Conditions and applicable laws. Please use this site only for genuine research or business inquiries. Do not scrape content, attempt unauthorized access, or upload harmful files.

2. Research Use Only
All reference standards, impurities, metabolites, labeled compounds, and custom-synthesized chemicals on this website are strictly for laboratory research and analytical testing by qualified professionals. They are not for human clinical, therapeutic, diagnostic, or household use.

3. Product Information & Images
Product descriptions, SKU, CAS numbers, molecular formulas, molecular weights, purity specs, and images are for reference only. Final specifications are confirmed on the batch-specific Certificate of Analysis (CoA) upon written agreement.

4. Reference Prices
Any reference price shown on a product page is indicative only and not a binding offer. This website has no shopping cart or online checkout. Final prices and terms are provided only in formal written quotes.

5. Stock Availability
Stock labels (In Stock, Low Stock, Made to Order / Out of Stock) are indicative and confirmed when we review your inquiry.

6. Inquiries & Accuracy
Submitting a contact or quote form starts a conversation and does not create a binding contract. You confirm that the details and files you submit are accurate and lawful.

7. Intellectual Property
Chembros Pharma branding, logos, text, and site content belong to Chembros Pharma. Chemical structures and files you submit in confidential inquiries remain your property.

8. Third-Party Services
This website uses Supabase PostgreSQL for database storage and may link to external sites such as LinkedIn. Chembros Pharma is not responsible for external websites.

9. Limitation of Liability
To the extent allowed by Indian law, this website is provided "as is" without warranties. Chembros Pharma is not liable for indirect or business-interruption damages from using website content.

10. Updates to Terms
We may update website content, product listings, and these Terms & Conditions at any time by posting changes here.

11. Governing Law
These Terms & Conditions are governed by the laws of India. Any disputes are subject to the courts at Faridabad, Haryana, India.`,
    fr: `1. Utilisation du Site Web
En accédant au site de Chembros Pharma, vous acceptez les présentes Conditions Générales. Vous vous engagez à utiliser le site de manière licite et à ne procéder à aucune extraction automatisée non autorisée, tentative d'intrusion ou transmission de fichiers malveillants.

2. Usage Strictement Réservé à la Recherche
Tous les étalons chimiques, impuretés, métabolites et composés présentés sur ce site sont destinés exclusivement à la recherche en laboratoire et au développement analytique par des professionnels qualifiés. Ils ne sont pas destinés à un usage clinique humain, diagnostique ou domestique.

3. Informations Produits, Descriptions et Images
Les descriptions, données chimiques, photographies et schémas sont fournis à titre purement indicatif. Les spécifications définitives sont régies par le Certificat d'Analyse du lot fourni lors d'un accord écrit.

4. Prix Indicatifs
Lorsqu'un prix de référence facultatif est affiché sur une fiche produit, il est purement indicatif et ne constitue pas une offre contractuelle. Ce site ne propose ni panier ni paiement en ligne ; les prix définitifs sont confirmés uniquement par devis écrit.

5. Disponibilité des Produits et des Stocks
Les indicateurs de stock affichés (« En Stock », « Stock Limité », « Sur Commande / Épuisé ») sont indicatifs et doivent être confirmés lors du traitement de votre demande.

6. Soumission de Demandes et Exactitude des Informations
L'envoi d'un formulaire de contact ou de devis ne constitue pas une commande ferme ni un engagement contractuel. Vous garantissez l'exactitude et la licéité des informations et fichiers que vous transmettez.

7. Propriété Intellectuelle
Les marques, logos, contenus et documents de Chembros Pharma demeurent sa propriété intellectuelle exclusive. Les informations confidentielles transmises par les clients restent la propriété de ces derniers.

8. Services Tiers
Le site s'appuie sur des services d'infrastructure tels que Supabase PostgreSQL et peut contenir des liens vers des plateformes tierces (comme LinkedIn) régies par leurs propres conditions.

9. Limitation de Responsabilité
Dans toute la mesure permise par le droit indien applicable, le site est fourni « en l'état » sans garantie implicite, et Chembros Pharma décline toute responsabilité pour les dommages indirects liés à l'utilisation informative du site.

10. Modifications
Chembros Pharma se réserve le droit de modifier le contenu du catalogue et les présentes conditions à tout moment.

11. Droit Applicable et Juridiction
Les présentes Conditions sont régies par le droit indien et relèvent de la compétence des tribunaux de Faridabad, Haryana, Inde, sous réserve des dispositions légales applicables.`,
    zh: `1. 网站使用规范
访问或使用 Chembros Pharma 网站即表示您同意遵守本条款与条件及相关适用法律。您不得滥用本网站、进行未经授权的自动化爬取、尝试未授权访问或上传恶意文件。

2. 仅限科研与实验室用途
本网站展示的所有化学对照品、杂质标准品、代谢物、稳定同位素标记化合物及定制合成物质仅限具备资质的科研机构与专业人员用于实验室研究与分析方法开发，严禁用于人体临床治疗、诊断、兽用或家庭用途。

3. 产品信息、描述与图片说明
网站展示的产品说明、化学参数（SKU、CAS 号、分子式、分子量、纯度指标）、结构示意图及实验室图片仅供参考。最终批产品技术指标以双方书面确认及随货出具的分析证书（CoA）为准。

4. 参考价格说明（如显示）
个别产品详情页如展示可选参考价格，仅供初步参考，不构成具有约束力的报价或在线交易价格。本网站不提供购物车、在线下单或在线支付功能；最终价格与商务条件以正式书面报价单为准。

5. 产品与库存状态说明
网站显示的库存状态（如“现货供应”、“库存紧张”、“需定制 / 缺货”）仅反映提交咨询时的参考库存状态，需由团队在受理咨询时最终确认。

6. 咨询提交与用户提供信息的准确性
提交联系表单或报价申请仅用于启动业务与技术沟通，不构成具有法律约束力的采购合同。您应确保所提交的联系方式、技术参数及附件真实、合法且不侵犯第三方知识产权。

7. 知识产权
Chembros Pharma 的商标、标识、网页设计及专有文字内容均归 Chembros Pharma 所有；客户通过保密咨询提交的分子结构或技术文件仍归提交方所有。

8. 第三方服务
本网站使用 Supabase PostgreSQL 等第三方云基础设施（及可选配置的媒体或邮件服务），并可能包含指向 LinkedIn 等外部网站的链接；第三方平台的政策独立适用。

9. 责任限制
在适用印度法律允许的最大范围内，本网站及其资讯内容按“现状”及“可用”基础提供，Chembros Pharma 不对因使用网站资讯内容而产生的任何间接或衍生损失承担责任。

10. 内容与条款变更
Chembros Pharma 保留随时更新网站产品信息、库存显示及修改本条款与条件的权利。

11. 适用法律与管辖权
本条款与条件受印度法律管辖并据其解释。因使用本网站引起的任何争议，在适用法律允许范围内均提交印度哈里亚纳邦法里达巴德（Faridabad, Haryana, India）有管辖权的法院处理。`
  }
};
