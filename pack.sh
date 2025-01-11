#!/bin/bash
dir=$(dirname "$BASH_SOURCE")
cd $dir

# Style
NF="\033[0m"
FB="\033[1m"
CG="\033[38;5;45m"
C="\033[38;5;74m"

# Paths
packages=../packages
path=$packages/core
dist=$path/dist
node_modules=$path/node_modules

# Begin
echo -e "${FB}${CG}Packing IGRA..."

# Pack main
../.sh/pack.sh core

# Copy common to main
echo -ne "  ${C}Copying common to main..."
mkdir $dist/core/src/common && \
cp -r $dist/common/src/* $dist/core/src/common/ && \
echo -e " OK"

# Auto generate package.json exports
echo -ne "  ${C}Generating package.json exports..."
../.sh/generateExports.ts $path/package.json $dist/core/src && \
echo -e " OK"

# Pack backend
../.sh/pack.sh backend

# Move backend to main package root
echo -ne "  ${C}Moving backend to package..."
mv $packages/backend $path/backend && \
echo -e " OK"

# Copy version from main to backend
echo -ne "  ${C}Moving backend to package..."
../.sh/copyVersion.ts $path/package.json $path/backend/package.json && \
echo -e " OK"

# Done
echo -e "${FB}${CG}Done packing IGRA.${FN}"

