#!/bin/bash

echo "Checking Docker installation..."

# Check if Docker is installed
if ! command -v docker &> /dev/null
then
    echo "Docker could not be found. Starting installation process..."
    
    # Ensure curl is installed
    if ! command -v curl &> /dev/null
    then
        echo "Installing curl..."
        sudo apt-get update
        sudo apt-get install -y curl
    fi

    # Download and run Docker installation script
    echo "Downloading Docker install script..."
    curl -fsSL https://get.docker.com -o get-docker.sh
    sudo sh get-docker.sh
    
    # Start and enable Docker service
    sudo systemctl start docker
    sudo systemctl enable docker
    
    # Add current user to the docker group
    echo "Adding $USER to the docker group..."
    sudo usermod -aG docker $USER
    
    echo "Docker has been successfully installed."
    echo "IMPORTANT: Please log out and log back in, or run 'su - $USER' to apply docker group permissions."
else
    echo "✅ Docker is already installed: $(docker --version)"
fi

# Check for Docker Compose
if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null
then
    echo "Docker Compose could not be found. Installing Docker Compose plugin..."
    sudo apt-get update
    sudo apt-get install -y docker-compose-plugin
else
    echo "✅ Docker Compose is already installed"
fi

echo "All dependencies checked. You can now run 'docker compose up -d' using your docker-compose.yml file."
