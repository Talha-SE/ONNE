# Setup nginx
sudo apt update
sudo apt install nginx

# Configure nginx for API
sudo nano /etc/nginx/sites-available/Onne

# Add this configuration:
# server {
#     listen 80;
#     server_name api.yourdomain.com;
#     
#     location / {
#         proxy_pass http://localhost:3001;
#         proxy_http_version 1.1;
#         proxy_set_header Upgrade $http_upgrade;
#         proxy_set_header Connection 'upgrade';
#         proxy_set_header Host $host;
#         proxy_cache_bypass $http_upgrade;
#     }
# }

# Enable the site
sudo ln -s /etc/nginx/sites-available/Onne /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2
sudo npm install -g pm2

# Clone and setup backend
git clone <your-repo-url>
cd Onne/backend
npm install --production

# Setup environment
cp .env.example .env
nano .env  # Edit with your credentials

# Deploy slash commands
node src/utils/deploy-commands.js

# Start with PM2
pm2 start src/index.js --name Onne
pm2 save
pm2 startup

# Install MongoDB (if not using Atlas)
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
sudo apt-get update
sudo apt-get install -y mongodb-org
sudo systemctl start mongod
sudo systemctl enable mongod

# Setup SSL with Let's Encrypt (optional but recommended)
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d api.yourdomain.com

# Monitor logs
pm2 logs Onne

