#!/bin/bash
dir=$(dirname "$BASH_SOURCE")
cd $dir

# Style
source ../.sh/style.sh

# Paths
packages=../packages
path=$packages/core
dist=$path/dist
node_modules=$path/node_modules

# Begin
echo -e "${B}${C1}Packing IGRA..."

# Pack main
../.sh/pack.sh core

# Copy common to main
echo -ne "  ${C2}Copying common to main..."
mkdir $dist/core/src/common && \
cp -r $dist/common/src/* $dist/core/src/common/ && \
echo -e " OK"

# Auto generate package.json exports
echo -ne "  ${C2}Generating package.json exports..."
../.sh/generateExports.ts $path $dist/core/src && \
echo -e " OK"

# Pack backend
read -p "  Repack backend? (Y/n): " repackBackend
if [[ $repackBackend == 'Y' || $repackBackend == '' ]]; then ../.sh/pack.sh backend; fi;

# Move backend to main package root
echo -ne "  ${C2}Moving backend to package..."
mv $packages/backend $path/backend && \
echo -e " OK"

# Copy version from main to backend
echo -ne "  ${C2}Matching package versions..."
../.sh/copyVersion.ts $path/package.json $path/backend/package.json && \
echo -e " OK"

# Done
echo -e "${B}${C1}Done packing IGRA.${FN}"

