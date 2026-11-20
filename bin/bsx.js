#!/usr/bin/env node

import { tratarErro } from '../CLI/main.js'
import { principal } from '../CLI/bsx.js'

principal().catch((erro) => tratarErro('bsx', erro))
