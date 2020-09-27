"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const base_1 = require("../../base");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const shadergraph_1 = __importDefault(require("../../shadergraph"));
const type_1 = require("../../type");
const utils_1 = require("../../utils");
function findConnectNodes(slot, nodes) {
    if (!slot.connectSlot)
        return;
    let connectNode = slot.connectSlot.node;
    if (connectNode) {
        if (!nodes.includes(connectNode)) {
            nodes.push(connectNode);
        }
        else {
            return;
        }
        connectNode.inputSlots.forEach(slot => {
            findConnectNodes(slot, nodes);
        });
    }
}
class MasterNode extends base_1.ShaderNode {
    constructor() {
        super(...arguments);
        this.vsSlotIndices = [];
        this.fsSlotIndices = [];
        this.templatePath = '';
        this.isMasterNode = true;
        this.concretePrecisionType = type_1.ConcretePrecisionType.Fixed;
        this.properties = [];
    }
    getConnectNodes(slotIndices) {
        let inputSlots = [];
        slotIndices.forEach(name => {
            let slot = this.getSlotWithSlotName(name);
            if (slot) {
                inputSlots.push(slot);
            }
        });
        let nodes = [];
        inputSlots.forEach(slot => {
            findConnectNodes(slot, nodes);
        });
        nodes.sort((a, b) => b.priority - a.priority);
        return nodes;
    }
    generateVsCode() {
        let code = ['\n'];
        let nodes = this.getConnectNodes(this.vsSlotIndices);
        nodes.forEach(node => {
            node.generateCode().split('\n').forEach(c => {
                code.push('    ' + c);
            });
        });
        return code.join('\n');
    }
    generateFsCode() {
        let code = ['\n'];
        let nodes = this.getConnectNodes(this.fsSlotIndices);
        nodes.forEach(node => {
            node.generateCode().split('\n').forEach(c => {
                c += ` // ${node.constructor.name}`;
                code.push('    ' + c);
            });
        });
        return code.join('\n');
    }
    generatePropertiesCode() {
        let uniform = '\n';
        let mtl = '\n';
        let uniformSampler = '';
        let properties = this.properties;
        properties.sort((a, b) => {
            return b.concretePrecision - a.concretePrecision;
        });
        let blockUniformCount = 0;
        properties.forEach(p => {
            var _a;
            let precision = '';
            let mtlValue = '';
            let value = p.defaultValue;
            let isColor = value.r !== undefined;
            let x = isColor ? value.r : value.x;
            let y = isColor ? value.g : value.y;
            let z = isColor ? value.b : value.z;
            let w = isColor ? value.a : value.w;
            let concretePrecision = (_a = p.node) === null || _a === void 0 ? void 0 : _a.outputSlots[0].concretePrecision;
            if (concretePrecision === 1) {
                precision = 'float';
                mtlValue = `${value}`;
            }
            else if (concretePrecision === 2) {
                precision = 'vec2';
                mtlValue = `[${x}, ${y}]`;
            }
            else if (concretePrecision === 3) {
                precision = 'vec4';
                mtlValue = `[${x}, ${y}, ${z}, 0]`;
            }
            else if (concretePrecision === 4) {
                precision = 'vec4';
                mtlValue = `[${x}, ${y}, ${z},  ${w}]`;
            }
            else if (concretePrecision === type_1.TextureConcretePrecision.Texture2D) {
                precision = 'sampler2D';
                mtlValue = 'white';
            }
            else if (concretePrecision === type_1.TextureConcretePrecision.TextureCube) {
                precision = 'samplerCube';
                mtlValue = 'white';
            }
            let editorStr = isColor ? `, editor: { type: color }` : '';
            if (concretePrecision < type_1.TextureConcretePrecision.Texture2D) {
                uniform += `    ${precision} ${p.name};\n`;
                blockUniformCount++;
            }
            else {
                uniformSampler += `  uniform ${precision} ${p.name};\n`;
            }
            mtl += `        ${p.name}: { value: ${mtlValue} ${editorStr}}\n`;
        });
        if (blockUniformCount === 0) {
            uniform += '    vec4 empty_value;\n';
        }
        return {
            uniform,
            uniformSampler,
            mtl,
        };
    }
    replaceChunks(code) {
        let depChunks = ['common'];
        let allNodes = shadergraph_1.default.allNodes;
        for (let i = 0; i < allNodes.length; i++) {
            for (let j = 0; j < allNodes[i].length; j++) {
                let node = allNodes[i][j];
                for (let k = 0; k < node.depChunks.length; k++) {
                    if (!depChunks.includes(node.depChunks[k])) {
                        depChunks.push(node.depChunks[k]);
                    }
                }
            }
        }
        let chunkIncludes = '\n';
        let chunks = '\n';
        depChunks.forEach(chunkName => {
            let chunkPath = path_1.default.join(utils_1.shaderTemplatesDir, `chunks/${chunkName}.chunk`);
            let chunk = fs_1.default.readFileSync(chunkPath, 'utf-8');
            if (!chunk) {
                console.error(`Can not find chunk with path [${chunkPath}]`);
                return;
            }
            chunks += chunk + '\n';
            chunkIncludes += `  #include <shader_graph_${chunkName}>\n`;
        });
        code = code.replace('{{chunks}}', chunks);
        code = code.replace('{{vs_chunks}}', chunkIncludes);
        code = code.replace('{{fs_chunks}}', chunkIncludes);
        return code;
    }
    generateVarInit(code) {
        let depVarings = [];
        let allNodes = shadergraph_1.default.allNodes;
        allNodes.forEach(nodes => {
            nodes.forEach(node => {
                node.depVarings.forEach(varing => {
                    if (!depVarings.includes(varing)) {
                        depVarings.push(varing);
                    }
                });
            });
        });
        let vs_var_init = [''];
        let fs_var_init = [''];
        if (depVarings.includes(type_1.NormalSpace.World)
            || depVarings.includes(type_1.NormalSpace.View)
            || depVarings.includes(type_1.NormalSpace.Tangent)
            || depVarings.includes(type_1.NormalMapSpace)
            || depVarings.includes(type_1.ViewDirectionSpace.Object)) {
            vs_var_init.push('mat4 matWorld, matWorldIT;');
            vs_var_init.push('CCGetWorldMatrixFull(matWorld, matWorldIT);');
        }
        else {
            vs_var_init.push('mat4 matWorld;');
            vs_var_init.push('CCGetWorldMatrix(matWorld);');
        }
        code = code.replace('{{vs_var_init}}', vs_var_init.map(d => '    ' + d).join('\n'));
        code = code.replace('{{fs_var_init}}', fs_var_init.map(d => '    ' + d).join('\n'));
        return code;
    }
    generateVarings(code) {
        let depVarings = [];
        let allNodes = shadergraph_1.default.allNodes;
        allNodes.forEach(nodes => {
            nodes.forEach(node => {
                node.depVarings.forEach(varing => {
                    if (!depVarings.includes(varing)) {
                        depVarings.push(varing);
                    }
                });
            });
        });
        let vs_varing_define = [''];
        let vs_varing = [''];
        let fs_varing_define = [''];
        let fs_varing = [''];
        if (depVarings.includes(type_1.NormalSpace.World)
            || depVarings.includes(type_1.NormalSpace.View)
            || depVarings.includes(type_1.NormalSpace.Tangent)
            || depVarings.includes(type_1.NormalSpace.Object)
            || depVarings.includes(type_1.NormalMapSpace)) {
            vs_varing_define.push('in vec3 a_normal;');
        }
        if (depVarings.includes(type_1.NormalSpace.World)
            || depVarings.includes(type_1.NormalSpace.View)
            || depVarings.includes(type_1.NormalSpace.Tangent)
            || depVarings.includes(type_1.NormalMapSpace)) {
            vs_varing.push('vec3 worldNormal = normalize((matWorldIT * vec4(normal, 0.0)).xyz);');
        }
        if (depVarings.includes(type_1.NormalSpace.View)) {
            vs_varing.push('vec3 viewNormal = normalize((cc_matView * vec4(worldNormal, 0.0)).xyz);');
        }
        if (depVarings.includes(type_1.NormalSpace.Tangent) || depVarings.includes(type_1.NormalMapSpace)) {
            vs_varing.push('v_tangent = normalize((matWorld * vec4(tangent.xyz, 0.0)).xyz);');
            vs_varing.push('v_bitangent = cross(worldNormal, v_tangent) * tangent.w;');
            vs_varing_define.push('out vec3 v_tangent;');
            vs_varing_define.push('out vec3 v_bitangent;');
            fs_varing_define.push('in vec3 v_tangent;');
            fs_varing_define.push('in vec3 v_bitangent;');
        }
        if (depVarings.includes(type_1.ViewDirectionSpace.World) || depVarings.includes(type_1.ViewDirectionSpace.View) || depVarings.includes(type_1.ViewDirectionSpace.Object)) {
            vs_varing.push('vec3 worldView = cc_cameraPos.xyz - worldPosition.xyz;');
        }
        if (depVarings.includes(type_1.ViewDirectionSpace.View)) {
            vs_varing.push('vec3 viewView = (cc_matView * vec4(worldView, 0.0))).xyz;');
        }
        if (depVarings.includes(type_1.ViewDirectionSpace.Object)) {
            vs_varing.push('vec3 view = (matWorldIT * vec4(worldView, 0.0)).xyz;');
        }
        depVarings.forEach(varing => {
            if (varing === type_1.PositionSpace.Object) {
                vs_varing_define.push('out vec3 v_pos;');
                vs_varing.push('v_pos = position.xyz;');
                fs_varing_define.push('in vec3 v_pos;');
                fs_varing.push('vec4 position = vec4(v_pos, 1.);');
            }
            else if (varing === type_1.PositionSpace.View) {
                vs_varing_define.push('out vec3 v_viewPos;');
                vs_varing.push('v_viewPos = viewPosition.xyz;');
                fs_varing_define.push('in vec3 v_viewPos;');
                fs_varing.push('vec4 viewPosition = vec4(v_viewPos, 1.);');
            }
            else if (varing === type_1.PositionSpace.World || varing === type_1.PositionSpace.AbsoluteWorld) {
                vs_varing_define.push('out vec3 v_worldPos;');
                vs_varing.push('v_worldPos = worldPosition.xyz;');
                fs_varing_define.push('in vec3 v_worldPos;');
                fs_varing.push('vec4 worldPosition = vec4(v_worldPos, 1.);');
            }
            else if (varing === type_1.PositionSpace.Tangent) {
            }
            else if (varing === type_1.NormalSpace.Object) {
                vs_varing_define.push('out vec3 v_normal;');
                vs_varing.push('v_normal = normal;');
                fs_varing_define.push('in vec3 v_normal;');
                fs_varing.push('vec3 normal = v_normal;');
            }
            else if (varing === type_1.NormalSpace.View) {
                vs_varing_define.push('out vec3 v_viewNormal;');
                vs_varing.push('v_viewNormal = viewNormal;');
                fs_varing_define.push('in vec3 v_viewNormal;');
                fs_varing.push('vec3 viewNormal = v_viewNormal;');
            }
            else if (varing === type_1.NormalSpace.World) {
                vs_varing_define.push('out vec3 v_worldNormal;');
                vs_varing.push('v_worldNormal = worldNormal;');
                fs_varing_define.push('in vec3 v_worldNormal;');
                fs_varing.push('vec3 worldNormal = v_worldNormal;');
            }
            else if (varing === type_1.NormalSpace.Tangent) {
            }
            else if (varing === type_1.ViewDirectionSpace.Object) {
                vs_varing_define.push('out vec3 v_view;');
                vs_varing.push('v_view = view;');
                fs_varing_define.push('in vec3 v_view;');
                fs_varing.push('vec3 view = v_view;');
            }
            else if (varing === type_1.ViewDirectionSpace.View) {
                vs_varing_define.push('out vec3 v_viewView;');
                vs_varing.push('v_viewView = viewView;');
                fs_varing_define.push('in vec3 v_viewView;');
                fs_varing.push('vec3 viewView = v_viewView;');
            }
            else if (varing === type_1.ViewDirectionSpace.World) {
                vs_varing_define.push('out vec3 v_worldView;');
                vs_varing.push('v_worldView = worldView;');
                fs_varing_define.push('in vec3 v_worldView;');
                fs_varing.push('vec3 worldView = v_worldView;');
            }
            else if (varing === type_1.ViewDirectionSpace.Tangent) {
            }
        });
        code = code.replace('{{vs_varing_define}}', vs_varing_define.map(d => '  ' + d).join('\n'));
        code = code.replace('{{vs_varing}}', vs_varing.map(d => '    ' + d).join('\n'));
        code = code.replace('{{fs_varing_define}}', fs_varing_define.map(d => '  ' + d).join('\n'));
        code = code.replace('{{fs_varing}}', fs_varing.map(d => '    ' + d).join('\n'));
        return code;
    }
    generateCode() {
        let code = fs_1.default.readFileSync(this.templatePath, 'utf-8');
        code = this.generateVarInit(code);
        code = this.generateVarings(code);
        const vsCode = this.generateVsCode();
        const fsCode = this.generateFsCode();
        code = code.replace('{{vs}}', vsCode);
        code = code.replace('{{fs}}', fsCode);
        code = this.replaceChunks(code);
        if (!this.properties || this.properties.length === 0) {
            code = code.replace(/properties: &props/g, '');
            code = code.replace(/properties: \*props/g, '');
        }
        let props = this.generatePropertiesCode();
        code = code.replace('{{properties}}', props.uniform);
        code = code.replace('{{properties_sampler}}', props.uniformSampler);
        code = code.replace('{{properties_mtl}}', props.mtl);
        // old shader graph version do not have vertex slots
        let vertexSlotNames = ['Vertex Position', 'Vertex Normal', 'Vertex Tangent', 'Position'];
        this.inputSlots.forEach(slot => {
            var tempName = `slot_${slot.displayName.replace(/ /g, '_')}`;
            let value;
            if (vertexSlotNames.includes(slot.displayName) || slot.displayName === 'Normal') {
                if (slot.connectSlot) {
                    value = slot.slotValue;
                }
            }
            else {
                value = slot.slotValue;
            }
            let reg = new RegExp(`{{${tempName} *=* *(.*)}}`);
            if (value === undefined) {
                let res = reg.exec(code);
                if (res) {
                    value = res[1];
                }
            }
            code = code.replace(reg, value);
        });
        vertexSlotNames.forEach(name => {
            var tempName = `slot_${name.replace(/ /g, '_')}`;
            let value = '';
            let reg = new RegExp(`{{${tempName} *=* *(.*)}}`);
            let res = reg.exec(code);
            if (res) {
                value = res[1];
            }
            code = code.replace(reg, value);
        });
        return code;
    }
}
exports.default = MasterNode;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiTWFzdGVyTm9kZS5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uLy4uLy4uL3NvdXJjZS9wYW5lbC9vcGVyYXRpb24vbm9kZXMvbWFzdGVyL01hc3Rlck5vZGUudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7QUFBQSxxQ0FBbUU7QUFDbkUsNENBQW9CO0FBQ3BCLGdEQUF3QjtBQUN4QixvRUFBNEM7QUFDNUMscUNBQTZJO0FBQzdJLHVDQUFpRDtBQUVqRCxTQUFTLGdCQUFnQixDQUFDLElBQWdCLEVBQUUsS0FBbUI7SUFDM0QsSUFBSSxDQUFDLElBQUksQ0FBQyxXQUFXO1FBQUUsT0FBTztJQUU5QixJQUFJLFdBQVcsR0FBRyxJQUFJLENBQUMsV0FBVyxDQUFDLElBQUksQ0FBQztJQUN4QyxJQUFJLFdBQVcsRUFBRTtRQUNiLElBQUksQ0FBQyxLQUFLLENBQUMsUUFBUSxDQUFDLFdBQVcsQ0FBQyxFQUFFO1lBQzlCLEtBQUssQ0FBQyxJQUFJLENBQUMsV0FBVyxDQUFDLENBQUM7U0FDM0I7YUFDSTtZQUNELE9BQU87U0FDVjtRQUVELFdBQVcsQ0FBQyxVQUFVLENBQUMsT0FBTyxDQUFDLElBQUksQ0FBQyxFQUFFO1lBQ2xDLGdCQUFnQixDQUFDLElBQUksRUFBRSxLQUFLLENBQUMsQ0FBQztRQUNsQyxDQUFDLENBQUMsQ0FBQTtLQUNMO0FBQ0wsQ0FBQztBQUVELE1BQXFCLFVBQVcsU0FBUSxpQkFBVTtJQUFsRDs7UUFFSSxrQkFBYSxHQUFhLEVBQUUsQ0FBQztRQUM3QixrQkFBYSxHQUFhLEVBQUUsQ0FBQztRQUU3QixpQkFBWSxHQUFHLEVBQUUsQ0FBQztRQUVsQixpQkFBWSxHQUFHLElBQUksQ0FBQztRQUNwQiwwQkFBcUIsR0FBRyw0QkFBcUIsQ0FBQyxLQUFLLENBQUM7UUFFcEQsZUFBVSxHQUFvQixFQUFFLENBQUM7SUFrWXJDLENBQUM7SUFoWUcsZUFBZSxDQUFDLFdBQXFCO1FBQ2pDLElBQUksVUFBVSxHQUFpQixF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LFFBQVEsY0FBYyxDQUFDLENBQUM7WUFDbEQsSUFBSSxHQUFHLEdBQUcsR0FBRyxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsQ0FBQztZQUN6QixJQUFJLEdBQUcsRUFBRTtnQkFDTCxLQUFLLEdBQUcsR0FBRyxDQUFDLENBQUMsQ0FBQyxDQUFDO2FBQ2xCO1lBQ0QsSUFBSSxHQUFHLElBQUksQ0FBQyxPQUFPLENBQUMsR0FBRyxFQUFFLEtBQUssQ0FBQyxDQUFDO1FBQ3BDLENBQUMsQ0FBQyxDQUFBO1FBRUYsT0FBTyxJQUFJLENBQUM7SUFDaEIsQ0FBQztDQUNKO0FBNVlELDZCQTRZQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IFNoYWRlck5vZGUsIFNoYWRlclNsb3QsIFNoYWRlclByb3BlcnkgfSBmcm9tIFwiLi4vLi4vYmFzZVwiO1xuaW1wb3J0IGZzIGZyb20gJ2ZzJztcbmltcG9ydCBwYXRoIGZyb20gJ3BhdGgnO1xuaW1wb3J0IFNoYWRlckdyYXBoIGZyb20gXCIuLi8uLi9zaGFkZXJncmFwaFwiO1xuaW1wb3J0IHsgQ29uY3JldGVQcmVjaXNpb25UeXBlLCBUZXh0dXJlQ29uY3JldGVQcmVjaXNpb24sIE5vcm1hbFNwYWNlLCBOb3JtYWxNYXBTcGFjZSwgVmlld0RpcmVjdGlvblNwYWNlLCBQb3NpdGlvblNwYWNlIH0gZnJvbSBcIi4uLy4uL3R5cGVcIjtcbmltcG9ydCB7IHNoYWRlclRlbXBsYXRlc0RpciB9IGZyb20gXCIuLi8uLi91dGlsc1wiO1xuXG5mdW5jdGlvbiBmaW5kQ29ubmVjdE5vZGVzKHNsb3Q6IFNoYWRlclNsb3QsIG5vZGVzOiBTaGFkZXJOb2RlW10pIHtcbiAgICBpZiAoIXNsb3QuY29ubmVjdFNsb3QpIHJldHVybjtcblxuICAgIGxldCBjb25uZWN0Tm9kZSA9IHNsb3QuY29ubmVjdFNsb3Qubm9kZTtcbiAgICBpZiAoY29ubmVjdE5vZGUpIHtcbiAgICAgICAgaWYgKCFub2Rlcy5pbmNsdWRlcyhjb25uZWN0Tm9kZSkpIHtcbiAgICAgICAgICAgIG5vZGVzLnB1c2goY29ubmVjdE5vZGUpO1xuICAgICAgICB9XG4gICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgY29ubmVjdE5vZGUuaW5wdXRTbG90cy5mb3JFYWNoKHNsb3QgPT4ge1xuICAgICAgICAgICAgZmluZENvbm5lY3ROb2RlcyhzbG90LCBub2Rlcyk7XG4gICAgICAgIH0pXG4gICAgfVxufVxuXG5leHBvcnQgZGVmYXVsdCBjbGFzcyBNYXN0ZXJOb2RlIGV4dGVuZHMgU2hhZGVyTm9kZSB7XG5cbiAgICB2c1Nsb3RJbmRpY2VzOiBzdHJpbmdbXSA9IFtdO1xuICAgIGZzU2xvdEluZGljZXM6IHN0cmluZ1tdID0gW107XG5cbiAgICB0ZW1wbGF0ZVBhdGggPSAnJztcblxuICAgIGlzTWFzdGVyTm9kZSA9IHRydWU7XG4gICAgY29uY3JldGVQcmVjaXNpb25UeXBlID0gQ29uY3JldGVQcmVjaXNpb25UeXBlLkZpeGVkO1xuXG4gICAgcHJvcGVydGllczogU2hhZGVyUHJvcGVyeVtdID0gW107XG5cbiAgICBnZXRDb25uZWN0Tm9kZXMoc2xvdEluZGljZXM6IHN0cmluZ1tdKSB7XG4gICAgICAgIGxldCBpbnB1dFNsb3RzOiBTaGFkZXJTbG90W10gPSBbXTtcbiAgICAgICAgc2xvdEluZGljZXMuZm9yRWFjaChuYW1lID0+IHtcbiAgICAgICAgICAgIGxldCBzbG90ID0gdGhpcy5nZXRTbG90V2l0aFNsb3ROYW1lKG5hbWUpXG4gICAgICAgICAgICBpZiAoc2xvdCkge1xuICAgICAgICAgICAgICAgIGlucHV0U2xvdHMucHVzaChzbG90KVxuICAgICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICBsZXQgbm9kZXM6IFNoYWRlck5vZGVbXSA9IFtdO1xuICAgICAgICBpbnB1dFNsb3RzLmZvckVhY2goc2xvdCA9PiB7XG4gICAgICAgICAgICBmaW5kQ29ubmVjdE5vZGVzKHNsb3QsIG5vZGVzKTtcbiAgICAgICAgfSlcblxuICAgICAgICBub2Rlcy5zb3J0KChhLCBiKSA9PiBiLnByaW9yaXR5IC0gYS5wcmlvcml0eSk7XG4gICAgICAgIHJldHVybiBub2RlcztcbiAgICB9XG5cbiAgICBnZW5lcmF0ZVZzQ29kZSgpIHtcbiAgICAgICAgbGV0IGNvZGU6IHN0cmluZ1tdID0gWydcXG4nXTtcblxuICAgICAgICBsZXQgbm9kZXMgPSB0aGlzLmdldENvbm5lY3ROb2Rlcyh0aGlzLnZzU2xvdEluZGljZXMpO1xuICAgICAgICBub2Rlcy5mb3JFYWNoKG5vZGUgPT4ge1xuICAgICAgICAgICAgbm9kZS5nZW5lcmF0ZUNvZGUoKS5zcGxpdCgnXFxuJykuZm9yRWFjaChjID0+IHtcbiAgICAgICAgICAgICAgICBjb2RlLnB1c2goJyAgICAnICsgYyk7XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfSlcblxuXG4gICAgICAgIHJldHVybiBjb2RlLmpvaW4oJ1xcbicpO1xuICAgIH1cblxuICAgIGdlbmVyYXRlRnNDb2RlKCkge1xuICAgICAgICBsZXQgY29kZTogc3RyaW5nW10gPSBbJ1xcbiddO1xuXG4gICAgICAgIGxldCBub2RlcyA9IHRoaXMuZ2V0Q29ubmVjdE5vZGVzKHRoaXMuZnNTbG90SW5kaWNlcyk7XG4gICAgICAgIG5vZGVzLmZvckVhY2gobm9kZSA9PiB7XG4gICAgICAgICAgICBub2RlLmdlbmVyYXRlQ29kZSgpLnNwbGl0KCdcXG4nKS5mb3JFYWNoKGMgPT4ge1xuICAgICAgICAgICAgICAgIGMgKz0gYCAvLyAke25vZGUuY29uc3RydWN0b3IubmFtZX1gXG4gICAgICAgICAgICAgICAgY29kZS5wdXNoKCcgICAgJyArIGMpO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgIH0pXG5cbiAgICAgICAgcmV0dXJuIGNvZGUuam9pbignXFxuJyk7XG4gICAgfVxuXG4gICAgZ2VuZXJhdGVQcm9wZXJ0aWVzQ29kZSgpIHtcbiAgICAgICAgbGV0IHVuaWZvcm0gPSAnXFxuJztcbiAgICAgICAgbGV0IG10bCA9ICdcXG4nXG4gICAgICAgIGxldCB1bmlmb3JtU2FtcGxlciA9ICcnO1xuXG4gICAgICAgIGxldCBwcm9wZXJ0aWVzID0gdGhpcy5wcm9wZXJ0aWVzO1xuICAgICAgICBwcm9wZXJ0aWVzLnNvcnQoKGEsIGIpID0+IHtcbiAgICAgICAgICAgIHJldHVybiBiLmNvbmNyZXRlUHJlY2lzaW9uIC0gYS5jb25jcmV0ZVByZWNpc2lvbjtcbiAgICAgICAgfSlcblxuICAgICAgICBsZXQgYmxvY2tVbmlmb3JtQ291bnQgPSAwO1xuXG4gICAgICAgIHByb3BlcnRpZXMuZm9yRWFjaChwID0+IHtcbiAgICAgICAgICAgIGxldCBwcmVjaXNpb24gPSAnJztcbiAgICAgICAgICAgIGxldCBtdGxWYWx1ZSA9ICcnO1xuXG4gICAgICAgICAgICBsZXQgdmFsdWUgPSBwLmRlZmF1bHRWYWx1ZTtcbiAgICAgICAgICAgIGxldCBpc0NvbG9yID0gdmFsdWUuciAhPT0gdW5kZWZpbmVkO1xuICAgICAgICAgICAgbGV0IHggPSBpc0NvbG9yID8gdmFsdWUuciA6IHZhbHVlLng7XG4gICAgICAgICAgICBsZXQgeSA9IGlzQ29sb3IgPyB2YWx1ZS5nIDogdmFsdWUueTtcbiAgICAgICAgICAgIGxldCB6ID0gaXNDb2xvciA/IHZhbHVlLmIgOiB2YWx1ZS56O1xuICAgICAgICAgICAgbGV0IHcgPSBpc0NvbG9yID8gdmFsdWUuYSA6IHZhbHVlLnc7XG5cbiAgICAgICAgICAgIGxldCBjb25jcmV0ZVByZWNpc2lvbiA9IHAubm9kZT8ub3V0cHV0U2xvdHNbMF0uY29uY3JldGVQcmVjaXNpb247XG5cbiAgICAgICAgICAgIGlmIChjb25jcmV0ZVByZWNpc2lvbiA9PT0gMSkge1xuICAgICAgICAgICAgICAgIHByZWNpc2lvbiA9ICdmbG9hdCc7XG4gICAgICAgICAgICAgICAgbXRsVmFsdWUgPSBgJHt2YWx1ZX1gXG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbHNlIGlmIChjb25jcmV0ZVByZWNpc2lvbiA9PT0gMikge1xuICAgICAgICAgICAgICAgIHByZWNpc2lvbiA9ICd2ZWMyJztcbiAgICAgICAgICAgICAgICBtdGxWYWx1ZSA9IGBbJHt4fSwgJHt5fV1gXG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbHNlIGlmIChjb25jcmV0ZVByZWNpc2lvbiA9PT0gMykge1xuICAgICAgICAgICAgICAgIHByZWNpc2lvbiA9ICd2ZWM0JztcbiAgICAgICAgICAgICAgICBtdGxWYWx1ZSA9IGBbJHt4fSwgJHt5fSwgJHt6fSwgMF1gXG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbHNlIGlmIChjb25jcmV0ZVByZWNpc2lvbiA9PT0gNCkge1xuICAgICAgICAgICAgICAgIHByZWNpc2lvbiA9ICd2ZWM0JztcbiAgICAgICAgICAgICAgICBtdGxWYWx1ZSA9IGBbJHt4fSwgJHt5fSwgJHt6fSwgICR7d31dYFxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSBpZiAoY29uY3JldGVQcmVjaXNpb24gPT09IFRleHR1cmVDb25jcmV0ZVByZWNpc2lvbi5UZXh0dXJlMkQpIHtcbiAgICAgICAgICAgICAgICBwcmVjaXNpb24gPSAnc2FtcGxlcjJEJ1xuICAgICAgICAgICAgICAgIG10bFZhbHVlID0gJ3doaXRlJ1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSBpZiAoY29uY3JldGVQcmVjaXNpb24gPT09IFRleHR1cmVDb25jcmV0ZVByZWNpc2lvbi5UZXh0dXJlQ3ViZSkge1xuICAgICAgICAgICAgICAgIHByZWNpc2lvbiA9ICdzYW1wbGVyQ3ViZSdcbiAgICAgICAgICAgICAgICBtdGxWYWx1ZSA9ICd3aGl0ZSdcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgbGV0IGVkaXRvclN0ciA9IGlzQ29sb3IgPyBgLCBlZGl0b3I6IHsgdHlwZTogY29sb3IgfWAgOiAnJ1xuXG4gICAgICAgICAgICBpZiAoY29uY3JldGVQcmVjaXNpb24gPCBUZXh0dXJlQ29uY3JldGVQcmVjaXNpb24uVGV4dHVyZTJEKSB7XG4gICAgICAgICAgICAgICAgdW5pZm9ybSArPSBgICAgICR7cHJlY2lzaW9ufSAke3AubmFtZX07XFxuYDtcbiAgICAgICAgICAgICAgICBibG9ja1VuaWZvcm1Db3VudCsrO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICAgICAgdW5pZm9ybVNhbXBsZXIgKz0gYCAgdW5pZm9ybSAke3ByZWNpc2lvbn0gJHtwLm5hbWV9O1xcbmA7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBtdGwgKz0gYCAgICAgICAgJHtwLm5hbWV9OiB7IHZhbHVlOiAke210bFZhbHVlfSAke2VkaXRvclN0cn19XFxuYFxuICAgICAgICB9KVxuXG4gICAgICAgIGlmIChibG9ja1VuaWZvcm1Db3VudCA9PT0gMCkge1xuICAgICAgICAgICAgdW5pZm9ybSArPSAnICAgIHZlYzQgZW1wdHlfdmFsdWU7XFxuJ1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgIHVuaWZvcm0sXG4gICAgICAgICAgICB1bmlmb3JtU2FtcGxlcixcbiAgICAgICAgICAgIG10bCxcbiAgICAgICAgfTtcbiAgICB9XG5cbiAgICByZXBsYWNlQ2h1bmtzKGNvZGUpIHtcbiAgICAgICAgbGV0IGRlcENodW5rczogc3RyaW5nW10gPSBbJ2NvbW1vbiddO1xuICAgICAgICBsZXQgYWxsTm9kZXMgPSBTaGFkZXJHcmFwaC5hbGxOb2RlcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBhbGxOb2Rlcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgZm9yIChsZXQgaiA9IDA7IGogPCBhbGxOb2Rlc1tpXS5sZW5ndGg7IGorKykge1xuICAgICAgICAgICAgICAgIGxldCBub2RlID0gYWxsTm9kZXNbaV1bal07XG4gICAgICAgICAgICAgICAgZm9yIChsZXQgayA9IDA7IGsgPCBub2RlLmRlcENodW5rcy5sZW5ndGg7IGsrKykge1xuICAgICAgICAgICAgICAgICAgICBpZiAoIWRlcENodW5rcy5pbmNsdWRlcyhub2RlLmRlcENodW5rc1trXSkpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGRlcENodW5rcy5wdXNoKG5vZGUuZGVwQ2h1bmtzW2tdKVxuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgbGV0IGNodW5rSW5jbHVkZXMgPSAnXFxuJztcbiAgICAgICAgbGV0IGNodW5rcyA9ICdcXG4nO1xuICAgICAgICBkZXBDaHVua3MuZm9yRWFjaChjaHVua05hbWUgPT4ge1xuICAgICAgICAgICAgbGV0IGNodW5rUGF0aCA9IHBhdGguam9pbihzaGFkZXJUZW1wbGF0ZXNEaXIsIGBjaHVua3MvJHtjaHVua05hbWV9LmNodW5rYCk7XG4gICAgICAgICAgICBsZXQgY2h1bmsgPSBmcy5yZWFkRmlsZVN5bmMoY2h1bmtQYXRoLCAndXRmLTgnKTtcbiAgICAgICAgICAgIGlmICghY2h1bmspIHtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKGBDYW4gbm90IGZpbmQgY2h1bmsgd2l0aCBwYXRoIFske2NodW5rUGF0aH1dYClcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjaHVua3MgKz0gY2h1bmsgKyAnXFxuJztcbiAgICAgICAgICAgIGNodW5rSW5jbHVkZXMgKz0gYCAgI2luY2x1ZGUgPHNoYWRlcl9ncmFwaF8ke2NodW5rTmFtZX0+XFxuYDtcbiAgICAgICAgfSlcblxuICAgICAgICBjb2RlID0gY29kZS5yZXBsYWNlKCd7e2NodW5rc319JywgY2h1bmtzKTtcbiAgICAgICAgY29kZSA9IGNvZGUucmVwbGFjZSgne3t2c19jaHVua3N9fScsIGNodW5rSW5jbHVkZXMpO1xuICAgICAgICBjb2RlID0gY29kZS5yZXBsYWNlKCd7e2ZzX2NodW5rc319JywgY2h1bmtJbmNsdWRlcyk7XG5cbiAgICAgICAgcmV0dXJuIGNvZGU7XG4gICAgfVxuXG4gICAgZ2VuZXJhdGVWYXJJbml0KGNvZGU6IHN0cmluZyk6IHN0cmluZyB7XG4gICAgICAgIGxldCBkZXBWYXJpbmdzOiBudW1iZXJbXSA9IFtdXG4gICAgICAgIGxldCBhbGxOb2RlcyA9IFNoYWRlckdyYXBoLmFsbE5vZGVzO1xuICAgICAgICBhbGxOb2Rlcy5mb3JFYWNoKG5vZGVzID0+IHtcbiAgICAgICAgICAgIG5vZGVzLmZvckVhY2gobm9kZSA9PiB7XG4gICAgICAgICAgICAgICAgbm9kZS5kZXBWYXJpbmdzLmZvckVhY2godmFyaW5nID0+IHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKCFkZXBWYXJpbmdzLmluY2x1ZGVzKHZhcmluZykpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGRlcFZhcmluZ3MucHVzaCh2YXJpbmcpO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfSlcbiAgICAgICAgICAgIH0pXG4gICAgICAgIH0pXG5cbiAgICAgICAgbGV0IHZzX3Zhcl9pbml0OiBzdHJpbmdbXSA9IFsnJ11cbiAgICAgICAgbGV0IGZzX3Zhcl9pbml0OiBzdHJpbmdbXSA9IFsnJ11cblxuXG4gICAgICAgIGlmIChkZXBWYXJpbmdzLmluY2x1ZGVzKE5vcm1hbFNwYWNlLldvcmxkKVxuICAgICAgICAgICAgfHwgZGVwVmFyaW5ncy5pbmNsdWRlcyhOb3JtYWxTcGFjZS5WaWV3KVxuICAgICAgICAgICAgfHwgZGVwVmFyaW5ncy5pbmNsdWRlcyhOb3JtYWxTcGFjZS5UYW5nZW50KVxuICAgICAgICAgICAgfHwgZGVwVmFyaW5ncy5pbmNsdWRlcyhOb3JtYWxNYXBTcGFjZSlcbiAgICAgICAgICAgIHx8IGRlcFZhcmluZ3MuaW5jbHVkZXMoVmlld0RpcmVjdGlvblNwYWNlLk9iamVjdClcbiAgICAgICAgKSB7XG4gICAgICAgICAgICB2c192YXJfaW5pdC5wdXNoKCdtYXQ0IG1hdFdvcmxkLCBtYXRXb3JsZElUOycpO1xuICAgICAgICAgICAgdnNfdmFyX2luaXQucHVzaCgnQ0NHZXRXb3JsZE1hdHJpeEZ1bGwobWF0V29ybGQsIG1hdFdvcmxkSVQpOycpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdnNfdmFyX2luaXQucHVzaCgnbWF0NCBtYXRXb3JsZDsnKTtcbiAgICAgICAgICAgIHZzX3Zhcl9pbml0LnB1c2goJ0NDR2V0V29ybGRNYXRyaXgobWF0V29ybGQpOycpO1xuICAgICAgICB9XG5cbiAgICAgICAgY29kZSA9IGNvZGUucmVwbGFjZSgne3t2c192YXJfaW5pdH19JywgdnNfdmFyX2luaXQubWFwKGQgPT4gJyAgICAnICsgZCkuam9pbignXFxuJykpXG4gICAgICAgIGNvZGUgPSBjb2RlLnJlcGxhY2UoJ3t7ZnNfdmFyX2luaXR9fScsIGZzX3Zhcl9pbml0Lm1hcChkID0+ICcgICAgJyArIGQpLmpvaW4oJ1xcbicpKVxuXG4gICAgICAgIHJldHVybiBjb2RlXG5cbiAgICB9XG5cbiAgICBnZW5lcmF0ZVZhcmluZ3MoY29kZSkge1xuICAgICAgICBsZXQgZGVwVmFyaW5nczogbnVtYmVyW10gPSBbXVxuICAgICAgICBsZXQgYWxsTm9kZXMgPSBTaGFkZXJHcmFwaC5hbGxOb2RlcztcbiAgICAgICAgYWxsTm9kZXMuZm9yRWFjaChub2RlcyA9PiB7XG4gICAgICAgICAgICBub2Rlcy5mb3JFYWNoKG5vZGUgPT4ge1xuICAgICAgICAgICAgICAgIG5vZGUuZGVwVmFyaW5ncy5mb3JFYWNoKHZhcmluZyA9PiB7XG4gICAgICAgICAgICAgICAgICAgIGlmICghZGVwVmFyaW5ncy5pbmNsdWRlcyh2YXJpbmcpKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICBkZXBWYXJpbmdzLnB1c2godmFyaW5nKTtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH0pXG4gICAgICAgICAgICB9KVxuICAgICAgICB9KVxuXG4gICAgICAgIGxldCB2c192YXJpbmdfZGVmaW5lOiBzdHJpbmdbXSA9IFsnJ11cbiAgICAgICAgbGV0IHZzX3ZhcmluZzogc3RyaW5nW10gPSBbJyddXG4gICAgICAgIGxldCBmc192YXJpbmdfZGVmaW5lOiBzdHJpbmdbXSA9IFsnJ11cbiAgICAgICAgbGV0IGZzX3ZhcmluZzogc3RyaW5nW10gPSBbJyddXG5cbiAgICAgICAgaWYgKGRlcFZhcmluZ3MuaW5jbHVkZXMoTm9ybWFsU3BhY2UuV29ybGQpXG4gICAgICAgICAgICB8fCBkZXBWYXJpbmdzLmluY2x1ZGVzKE5vcm1hbFNwYWNlLlZpZXcpXG4gICAgICAgICAgICB8fCBkZXBWYXJpbmdzLmluY2x1ZGVzKE5vcm1hbFNwYWNlLlRhbmdlbnQpXG4gICAgICAgICAgICB8fCBkZXBWYXJpbmdzLmluY2x1ZGVzKE5vcm1hbFNwYWNlLk9iamVjdClcbiAgICAgICAgICAgIHx8IGRlcFZhcmluZ3MuaW5jbHVkZXMoTm9ybWFsTWFwU3BhY2UpKSB7XG4gICAgICAgICAgICB2c192YXJpbmdfZGVmaW5lLnB1c2goJ2luIHZlYzMgYV9ub3JtYWw7Jyk7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoZGVwVmFyaW5ncy5pbmNsdWRlcyhOb3JtYWxTcGFjZS5Xb3JsZClcbiAgICAgICAgICAgIHx8IGRlcFZhcmluZ3MuaW5jbHVkZXMoTm9ybWFsU3BhY2UuVmlldylcbiAgICAgICAgICAgIHx8IGRlcFZhcmluZ3MuaW5jbHVkZXMoTm9ybWFsU3BhY2UuVGFuZ2VudClcbiAgICAgICAgICAgIHx8IGRlcFZhcmluZ3MuaW5jbHVkZXMoTm9ybWFsTWFwU3BhY2UpKSB7XG4gICAgICAgICAgICB2c192YXJpbmcucHVzaCgndmVjMyB3b3JsZE5vcm1hbCA9IG5vcm1hbGl6ZSgobWF0V29ybGRJVCAqIHZlYzQobm9ybWFsLCAwLjApKS54eXopOycpO1xuICAgICAgICB9XG4gICAgICAgIGlmIChkZXBWYXJpbmdzLmluY2x1ZGVzKE5vcm1hbFNwYWNlLlZpZXcpKSB7XG4gICAgICAgICAgICB2c192YXJpbmcucHVzaCgndmVjMyB2aWV3Tm9ybWFsID0gbm9ybWFsaXplKChjY19tYXRWaWV3ICogdmVjNCh3b3JsZE5vcm1hbCwgMC4wKSkueHl6KTsnKVxuICAgICAgICB9XG4gICAgICAgIGlmIChkZXBWYXJpbmdzLmluY2x1ZGVzKE5vcm1hbFNwYWNlLlRhbmdlbnQpIHx8IGRlcFZhcmluZ3MuaW5jbHVkZXMoTm9ybWFsTWFwU3BhY2UpKSB7XG4gICAgICAgICAgICB2c192YXJpbmcucHVzaCgndl90YW5nZW50ID0gbm9ybWFsaXplKChtYXRXb3JsZCAqIHZlYzQodGFuZ2VudC54eXosIDAuMCkpLnh5eik7JylcbiAgICAgICAgICAgIHZzX3ZhcmluZy5wdXNoKCd2X2JpdGFuZ2VudCA9IGNyb3NzKHdvcmxkTm9ybWFsLCB2X3RhbmdlbnQpICogdGFuZ2VudC53OycpXG5cbiAgICAgICAgICAgIHZzX3ZhcmluZ19kZWZpbmUucHVzaCgnb3V0IHZlYzMgdl90YW5nZW50OycpXG4gICAgICAgICAgICB2c192YXJpbmdfZGVmaW5lLnB1c2goJ291dCB2ZWMzIHZfYml0YW5nZW50OycpXG5cbiAgICAgICAgICAgIGZzX3ZhcmluZ19kZWZpbmUucHVzaCgnaW4gdmVjMyB2X3RhbmdlbnQ7JylcbiAgICAgICAgICAgIGZzX3ZhcmluZ19kZWZpbmUucHVzaCgnaW4gdmVjMyB2X2JpdGFuZ2VudDsnKVxuICAgICAgICB9XG5cbiAgICAgICAgaWYgKGRlcFZhcmluZ3MuaW5jbHVkZXMoVmlld0RpcmVjdGlvblNwYWNlLldvcmxkKSB8fCBkZXBWYXJpbmdzLmluY2x1ZGVzKFZpZXdEaXJlY3Rpb25TcGFjZS5WaWV3KSB8fCBkZXBWYXJpbmdzLmluY2x1ZGVzKFZpZXdEaXJlY3Rpb25TcGFjZS5PYmplY3QpKSB7XG4gICAgICAgICAgICB2c192YXJpbmcucHVzaCgndmVjMyB3b3JsZFZpZXcgPSBjY19jYW1lcmFQb3MueHl6IC0gd29ybGRQb3NpdGlvbi54eXo7JylcbiAgICAgICAgfVxuICAgICAgICBpZiAoZGVwVmFyaW5ncy5pbmNsdWRlcyhWaWV3RGlyZWN0aW9uU3BhY2UuVmlldykpIHtcbiAgICAgICAgICAgIHZzX3ZhcmluZy5wdXNoKCd2ZWMzIHZpZXdWaWV3ID0gKGNjX21hdFZpZXcgKiB2ZWM0KHdvcmxkVmlldywgMC4wKSkpLnh5ejsnKVxuICAgICAgICB9XG4gICAgICAgIGlmIChkZXBWYXJpbmdzLmluY2x1ZGVzKFZpZXdEaXJlY3Rpb25TcGFjZS5PYmplY3QpKSB7XG4gICAgICAgICAgICB2c192YXJpbmcucHVzaCgndmVjMyB2aWV3ID0gKG1hdFdvcmxkSVQgKiB2ZWM0KHdvcmxkVmlldywgMC4wKSkueHl6OycpXG4gICAgICAgIH1cblxuICAgICAgICBkZXBWYXJpbmdzLmZvckVhY2godmFyaW5nID0+IHtcbiAgICAgICAgICAgIGlmICh2YXJpbmcgPT09IFBvc2l0aW9uU3BhY2UuT2JqZWN0KSB7XG4gICAgICAgICAgICAgICAgdnNfdmFyaW5nX2RlZmluZS5wdXNoKCdvdXQgdmVjMyB2X3BvczsnKVxuICAgICAgICAgICAgICAgIHZzX3ZhcmluZy5wdXNoKCd2X3BvcyA9IHBvc2l0aW9uLnh5ejsnKTtcbiAgICAgICAgICAgICAgICBmc192YXJpbmdfZGVmaW5lLnB1c2goJ2luIHZlYzMgdl9wb3M7Jyk7XG4gICAgICAgICAgICAgICAgZnNfdmFyaW5nLnB1c2goJ3ZlYzQgcG9zaXRpb24gPSB2ZWM0KHZfcG9zLCAxLik7Jyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbHNlIGlmICh2YXJpbmcgPT09IFBvc2l0aW9uU3BhY2UuVmlldykge1xuICAgICAgICAgICAgICAgIHZzX3ZhcmluZ19kZWZpbmUucHVzaCgnb3V0IHZlYzMgdl92aWV3UG9zOycpXG4gICAgICAgICAgICAgICAgdnNfdmFyaW5nLnB1c2goJ3Zfdmlld1BvcyA9IHZpZXdQb3NpdGlvbi54eXo7Jyk7XG4gICAgICAgICAgICAgICAgZnNfdmFyaW5nX2RlZmluZS5wdXNoKCdpbiB2ZWMzIHZfdmlld1BvczsnKTtcbiAgICAgICAgICAgICAgICBmc192YXJpbmcucHVzaCgndmVjNCB2aWV3UG9zaXRpb24gPSB2ZWM0KHZfdmlld1BvcywgMS4pOycpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSBpZiAodmFyaW5nID09PSBQb3NpdGlvblNwYWNlLldvcmxkIHx8IHZhcmluZyA9PT0gUG9zaXRpb25TcGFjZS5BYnNvbHV0ZVdvcmxkKSB7XG4gICAgICAgICAgICAgICAgdnNfdmFyaW5nX2RlZmluZS5wdXNoKCdvdXQgdmVjMyB2X3dvcmxkUG9zOycpXG4gICAgICAgICAgICAgICAgdnNfdmFyaW5nLnB1c2goJ3Zfd29ybGRQb3MgPSB3b3JsZFBvc2l0aW9uLnh5ejsnKTtcbiAgICAgICAgICAgICAgICBmc192YXJpbmdfZGVmaW5lLnB1c2goJ2luIHZlYzMgdl93b3JsZFBvczsnKTtcbiAgICAgICAgICAgICAgICBmc192YXJpbmcucHVzaCgndmVjNCB3b3JsZFBvc2l0aW9uID0gdmVjNCh2X3dvcmxkUG9zLCAxLik7Jyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbHNlIGlmICh2YXJpbmcgPT09IFBvc2l0aW9uU3BhY2UuVGFuZ2VudCkge1xuXG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbHNlIGlmICh2YXJpbmcgPT09IE5vcm1hbFNwYWNlLk9iamVjdCkge1xuICAgICAgICAgICAgICAgIHZzX3ZhcmluZ19kZWZpbmUucHVzaCgnb3V0IHZlYzMgdl9ub3JtYWw7JylcbiAgICAgICAgICAgICAgICB2c192YXJpbmcucHVzaCgndl9ub3JtYWwgPSBub3JtYWw7Jyk7XG4gICAgICAgICAgICAgICAgZnNfdmFyaW5nX2RlZmluZS5wdXNoKCdpbiB2ZWMzIHZfbm9ybWFsOycpO1xuICAgICAgICAgICAgICAgIGZzX3ZhcmluZy5wdXNoKCd2ZWMzIG5vcm1hbCA9IHZfbm9ybWFsOycpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSBpZiAodmFyaW5nID09PSBOb3JtYWxTcGFjZS5WaWV3KSB7XG4gICAgICAgICAgICAgICAgdnNfdmFyaW5nX2RlZmluZS5wdXNoKCdvdXQgdmVjMyB2X3ZpZXdOb3JtYWw7JylcbiAgICAgICAgICAgICAgICB2c192YXJpbmcucHVzaCgndl92aWV3Tm9ybWFsID0gdmlld05vcm1hbDsnKTtcbiAgICAgICAgICAgICAgICBmc192YXJpbmdfZGVmaW5lLnB1c2goJ2luIHZlYzMgdl92aWV3Tm9ybWFsOycpO1xuICAgICAgICAgICAgICAgIGZzX3ZhcmluZy5wdXNoKCd2ZWMzIHZpZXdOb3JtYWwgPSB2X3ZpZXdOb3JtYWw7Jyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbHNlIGlmICh2YXJpbmcgPT09IE5vcm1hbFNwYWNlLldvcmxkKSB7XG4gICAgICAgICAgICAgICAgdnNfdmFyaW5nX2RlZmluZS5wdXNoKCdvdXQgdmVjMyB2X3dvcmxkTm9ybWFsOycpXG4gICAgICAgICAgICAgICAgdnNfdmFyaW5nLnB1c2goJ3Zfd29ybGROb3JtYWwgPSB3b3JsZE5vcm1hbDsnKTtcbiAgICAgICAgICAgICAgICBmc192YXJpbmdfZGVmaW5lLnB1c2goJ2luIHZlYzMgdl93b3JsZE5vcm1hbDsnKTtcbiAgICAgICAgICAgICAgICBmc192YXJpbmcucHVzaCgndmVjMyB3b3JsZE5vcm1hbCA9IHZfd29ybGROb3JtYWw7Jyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbHNlIGlmICh2YXJpbmcgPT09IE5vcm1hbFNwYWNlLlRhbmdlbnQpIHtcblxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSBpZiAodmFyaW5nID09PSBWaWV3RGlyZWN0aW9uU3BhY2UuT2JqZWN0KSB7XG4gICAgICAgICAgICAgICAgdnNfdmFyaW5nX2RlZmluZS5wdXNoKCdvdXQgdmVjMyB2X3ZpZXc7JylcbiAgICAgICAgICAgICAgICB2c192YXJpbmcucHVzaCgndl92aWV3ID0gdmlldzsnKTtcbiAgICAgICAgICAgICAgICBmc192YXJpbmdfZGVmaW5lLnB1c2goJ2luIHZlYzMgdl92aWV3OycpO1xuICAgICAgICAgICAgICAgIGZzX3ZhcmluZy5wdXNoKCd2ZWMzIHZpZXcgPSB2X3ZpZXc7Jyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbHNlIGlmICh2YXJpbmcgPT09IFZpZXdEaXJlY3Rpb25TcGFjZS5WaWV3KSB7XG4gICAgICAgICAgICAgICAgdnNfdmFyaW5nX2RlZmluZS5wdXNoKCdvdXQgdmVjMyB2X3ZpZXdWaWV3OycpXG4gICAgICAgICAgICAgICAgdnNfdmFyaW5nLnB1c2goJ3Zfdmlld1ZpZXcgPSB2aWV3VmlldzsnKTtcbiAgICAgICAgICAgICAgICBmc192YXJpbmdfZGVmaW5lLnB1c2goJ2luIHZlYzMgdl92aWV3VmlldzsnKTtcbiAgICAgICAgICAgICAgICBmc192YXJpbmcucHVzaCgndmVjMyB2aWV3VmlldyA9IHZfdmlld1ZpZXc7Jyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbHNlIGlmICh2YXJpbmcgPT09IFZpZXdEaXJlY3Rpb25TcGFjZS5Xb3JsZCkge1xuICAgICAgICAgICAgICAgIHZzX3ZhcmluZ19kZWZpbmUucHVzaCgnb3V0IHZlYzMgdl93b3JsZFZpZXc7JylcbiAgICAgICAgICAgICAgICB2c192YXJpbmcucHVzaCgndl93b3JsZFZpZXcgPSB3b3JsZFZpZXc7Jyk7XG4gICAgICAgICAgICAgICAgZnNfdmFyaW5nX2RlZmluZS5wdXNoKCdpbiB2ZWMzIHZfd29ybGRWaWV3OycpO1xuICAgICAgICAgICAgICAgIGZzX3ZhcmluZy5wdXNoKCd2ZWMzIHdvcmxkVmlldyA9IHZfd29ybGRWaWV3OycpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSBpZiAodmFyaW5nID09PSBWaWV3RGlyZWN0aW9uU3BhY2UuVGFuZ2VudCkge1xuXG4gICAgICAgICAgICB9XG4gICAgICAgIH0pXG5cbiAgICAgICAgY29kZSA9IGNvZGUucmVwbGFjZSgne3t2c192YXJpbmdfZGVmaW5lfX0nLCB2c192YXJpbmdfZGVmaW5lLm1hcChkID0+ICcgICcgKyBkKS5qb2luKCdcXG4nKSlcbiAgICAgICAgY29kZSA9IGNvZGUucmVwbGFjZSgne3t2c192YXJpbmd9fScsIHZzX3ZhcmluZy5tYXAoZCA9PiAnICAgICcgKyBkKS5qb2luKCdcXG4nKSlcblxuICAgICAgICBjb2RlID0gY29kZS5yZXBsYWNlKCd7e2ZzX3ZhcmluZ19kZWZpbmV9fScsIGZzX3ZhcmluZ19kZWZpbmUubWFwKGQgPT4gJyAgJyArIGQpLmpvaW4oJ1xcbicpKVxuICAgICAgICBjb2RlID0gY29kZS5yZXBsYWNlKCd7e2ZzX3ZhcmluZ319JywgZnNfdmFyaW5nLm1hcChkID0+ICcgICAgJyArIGQpLmpvaW4oJ1xcbicpKVxuXG4gICAgICAgIHJldHVybiBjb2RlO1xuICAgIH1cblxuICAgIGdlbmVyYXRlQ29kZSgpIHtcbiAgICAgICAgbGV0IGNvZGUgPSBmcy5yZWFkRmlsZVN5bmModGhpcy50ZW1wbGF0ZVBhdGgsICd1dGYtOCcpO1xuXG4gICAgICAgIGNvZGUgPSB0aGlzLmdlbmVyYXRlVmFySW5pdChjb2RlKVxuICAgICAgICBjb2RlID0gdGhpcy5nZW5lcmF0ZVZhcmluZ3MoY29kZSk7XG5cbiAgICAgICAgY29uc3QgdnNDb2RlID0gdGhpcy5nZW5lcmF0ZVZzQ29kZSgpO1xuICAgICAgICBjb25zdCBmc0NvZGUgPSB0aGlzLmdlbmVyYXRlRnNDb2RlKCk7XG5cbiAgICAgICAgY29kZSA9IGNvZGUucmVwbGFjZSgne3t2c319JywgdnNDb2RlKTtcbiAgICAgICAgY29kZSA9IGNvZGUucmVwbGFjZSgne3tmc319JywgZnNDb2RlKTtcblxuICAgICAgICBjb2RlID0gdGhpcy5yZXBsYWNlQ2h1bmtzKGNvZGUpO1xuXG4gICAgICAgIGlmICghdGhpcy5wcm9wZXJ0aWVzIHx8IHRoaXMucHJvcGVydGllcy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgICAgIGNvZGUgPSBjb2RlLnJlcGxhY2UoL3Byb3BlcnRpZXM6ICZwcm9wcy9nLCAnJyk7XG4gICAgICAgICAgICBjb2RlID0gY29kZS5yZXBsYWNlKC9wcm9wZXJ0aWVzOiBcXCpwcm9wcy9nLCAnJyk7XG4gICAgICAgIH1cblxuICAgICAgICBsZXQgcHJvcHMgPSB0aGlzLmdlbmVyYXRlUHJvcGVydGllc0NvZGUoKTtcbiAgICAgICAgY29kZSA9IGNvZGUucmVwbGFjZSgne3twcm9wZXJ0aWVzfX0nLCBwcm9wcy51bmlmb3JtKTtcbiAgICAgICAgY29kZSA9IGNvZGUucmVwbGFjZSgne3twcm9wZXJ0aWVzX3NhbXBsZXJ9fScsIHByb3BzLnVuaWZvcm1TYW1wbGVyKTtcbiAgICAgICAgY29kZSA9IGNvZGUucmVwbGFjZSgne3twcm9wZXJ0aWVzX210bH19JywgcHJvcHMubXRsKTtcblxuXG4gICAgICAgIC8vIG9sZCBzaGFkZXIgZ3JhcGggdmVyc2lvbiBkbyBub3QgaGF2ZSB2ZXJ0ZXggc2xvdHNcbiAgICAgICAgbGV0IHZlcnRleFNsb3ROYW1lcyA9IFsnVmVydGV4IFBvc2l0aW9uJywgJ1ZlcnRleCBOb3JtYWwnLCAnVmVydGV4IFRhbmdlbnQnLCAnUG9zaXRpb24nXTtcblxuICAgICAgICB0aGlzLmlucHV0U2xvdHMuZm9yRWFjaChzbG90ID0+IHtcbiAgICAgICAgICAgIHZhciB0ZW1wTmFtZSA9IGBzbG90XyR7c2xvdC5kaXNwbGF5TmFtZS5yZXBsYWNlKC8gL2csICdfJyl9YDtcbiAgICAgICAgICAgIGxldCB2YWx1ZTtcbiAgICAgICAgICAgIGlmICh2ZXJ0ZXhTbG90TmFtZXMuaW5jbHVkZXMoc2xvdC5kaXNwbGF5TmFtZSkgfHwgc2xvdC5kaXNwbGF5TmFtZSA9PT0gJ05vcm1hbCcpIHtcbiAgICAgICAgICAgICAgICBpZiAoc2xvdC5jb25uZWN0U2xvdCkge1xuICAgICAgICAgICAgICAgICAgICB2YWx1ZSA9IHNsb3Quc2xvdFZhbHVlO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgICAgIHZhbHVlID0gc2xvdC5zbG90VmFsdWU7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGxldCByZWcgPSBuZXcgUmVnRXhwKGB7eyR7dGVtcE5hbWV9ICo9KiAqKC4qKX19YCk7XG4gICAgICAgICAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgICAgIGxldCByZXMgPSByZWcuZXhlYyhjb2RlKTtcbiAgICAgICAgICAgICAgICBpZiAocmVzKSB7XG4gICAgICAgICAgICAgICAgICAgIHZhbHVlID0gcmVzWzFdO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGNvZGUgPSBjb2RlLnJlcGxhY2UocmVnLCB2YWx1ZSk7XG4gICAgICAgIH0pXG5cbiAgICAgICAgdmVydGV4U2xvdE5hbWVzLmZvckVhY2gobmFtZSA9PiB7XG4gICAgICAgICAgICB2YXIgdGVtcE5hbWUgPSBgc2xvdF8ke25hbWUucmVwbGFjZSgvIC9nLCAnXycpfWA7XG4gICAgICAgICAgICBsZXQgdmFsdWUgPSAnJztcbiAgICAgICAgICAgIGxldCByZWcgPSBuZXcgUmVnRXhwKGB7eyR7dGVtcE5hbWV9ICo9KiAqKC4qKX19YCk7XG4gICAgICAgICAgICBsZXQgcmVzID0gcmVnLmV4ZWMoY29kZSk7XG4gICAgICAgICAgICBpZiAocmVzKSB7XG4gICAgICAgICAgICAgICAgdmFsdWUgPSByZXNbMV07XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBjb2RlID0gY29kZS5yZXBsYWNlKHJlZywgdmFsdWUpO1xuICAgICAgICB9KVxuXG4gICAgICAgIHJldHVybiBjb2RlO1xuICAgIH1cbn1cbiJdfQ==