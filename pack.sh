#!/bin/bash
dir=$(dirname "$BASH_SOURCE")
cd $dir

# Style
source ../.sh/style.sh

# Paths
packages=../packages
package=$packages/core
dist=$package/dist
src=$dist/core/src
node_modules=$package/node_modules

# Begin
echo -e "${B}${C1}Packing IGRA..."

# Pack main
../.sh/pack.sh core core

# Core and base merge
# Pack base
#../.sh/build.sh base
# Copy full base build to core
#echo -ne "  ${C2}Copying full base build to core..."
#cp -r ../base/dist/* $dist/base/src/ && \
#echo -e " OK"
# Merge node modules base to core
#../.sh/mergeModules.sh ../base $package && \

# Pack backend
../.sh/pack.sh backend backend

# Move backend to core package root
echo -ne "  ${C2}Moving backend to package..."
mv $packages/backend $package/backend && \
echo -e " OK"

# Done
echo -e "${B}${C1}Done packing IGRA.${FN}"

