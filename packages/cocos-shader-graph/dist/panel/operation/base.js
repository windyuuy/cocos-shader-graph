"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShaderEdge = exports.ShaderEdgeSlot = exports.ShaderSlot = exports.ShaderSlotType = exports.resetGlobalShaderSlotID = exports.ShaderNode = exports.ShaderPropery = void 0;
const utils_1 = require("./utils");
const type_1 = require("./type");
class ShaderPropery {
    constructor(obj) {
        this.type = {};
        this.data = {};
        this.name = '';
        this.node = null;
        this.type = obj.type;
        this.data = utils_1.getJsonObject(obj.JSONnodeData);
        this.name = this.data.m_Name;
        this.name = this.name.replace(/ /g, '_');
    }
    get defaultValue() {
        return this.data.m_Value;
    }
    get concretePrecision() {
        return utils_1.getValueConcretePrecision(this.defaultValue);
    }
}
exports.ShaderPropery = ShaderPropery;
class ShaderNode {
    // subgraphNode: SubGraphNode | null = null;
    constructor(data) {
        this.type = {};
        this.data = {};
        this.priority = 0;
        this.uuid = '';
        this.slots = [];
        this.slotsMap = new Map;
        this.deps = [];
        this.depChunks = [];
        this.depVarings = [];
        this.isMasterNode = false;
        this.isPropertyNode = false;
        this.concretePrecisionType = type_1.ConcretePrecisionType.AutoScale;
        this.fixedConcretePrecision = 0;
        this.type = data.typeInfo;
        this.data = utils_1.getJsonObject(data.JSONnodeData);
        this.uuid = this.data.m_GuidSerialized;
        this.slots = this.data.m_SerializableSlots.map(d => {
            let slot = new ShaderSlot(d, this);
            this.slotsMap.set(slot.id, slot);
            return slot;
        });
    }
    beforeGenreateCode() {
    }
    addDependency(dep) {
        if (dep === this) {
            return;
        }
        if (!this.deps.includes(dep)) {
            this.deps.push(dep);
        }
    }
    calcConcretePrecision() {
        if (this.fixedConcretePrecision > 0) {
            this.slots.forEach(slot => {
                slot._concretePrecision = this.fixedConcretePrecision;
            });
        }
        if (this.concretePrecisionType !== type_1.ConcretePrecisionType.Fixed) {
            let finalPrecision = 1;
            if (this.concretePrecisionType === type_1.ConcretePrecisionType.Min) {
                finalPrecision = 999;
                this.inputSlots.forEach(slot => {
                    let concretePrecision = slot.concretePrecision;
                    if (slot.connectSlot) {
                        concretePrecision = slot.connectSlot.concretePrecision;
                    }
                    finalPrecision = Math.min(finalPrecision, concretePrecision);
                });
            }
            else if (this.concretePrecisionType === type_1.ConcretePrecisionType.Max) {
                finalPrecision = -999;
                this.inputSlots.forEach(slot => {
                    let concretePrecision = slot.concretePrecision;
                    if (slot.connectSlot) {
                        concretePrecision = slot.connectSlot.concretePrecision;
                    }
                    finalPrecision = Math.max(finalPrecision, concretePrecision);
                });
            }
            else if (this.concretePrecisionType === type_1.ConcretePrecisionType.AutoScale) {
                finalPrecision = -999;
                let fitPrecisionMax = undefined;
                this.inputSlots.forEach(slot => {
                    let concretePrecision = slot.concretePrecision;
                    if (slot.connectSlot) {
                        concretePrecision = slot.connectSlot.concretePrecision;
                        if (finalPrecision < 0) {
                            finalPrecision = concretePrecision;
                        }
                        else {
                            if (concretePrecision == 1 || finalPrecision == 1) {
                                finalPrecision = Math.max(finalPrecision, concretePrecision);
                            }
                            else {
                                finalPrecision = Math.min(finalPrecision, concretePrecision);
                            }
                        }
                    }
                    else {
                        if (fitPrecisionMax == null) {
                            fitPrecisionMax = concretePrecision;
                        }
                        else {
                            fitPrecisionMax = Math.min(fitPrecisionMax, concretePrecision);
                        }
                    }
                });
                if (fitPrecisionMax != null) {
                    finalPrecision = Math.min(finalPrecision, fitPrecisionMax);
                }
            }
            else if (this.concretePrecisionType === type_1.ConcretePrecisionType.Texture) {
                finalPrecision = type_1.TextureConcretePrecision.Texture2D;
            }
            else {
                console.error('Not supported ConcretePrecisionType : ' + this.concretePrecisionType);
            }
            this.slots.forEach(slot => {
                slot._concretePrecision = finalPrecision;
            });
        }
    }
    setPriority(priority) {
        this.priority = Math.max(priority, this.priority);
        for (let i = 0; i < this.deps.length; i++) {
            this.deps[i].setPriority(this.priority + 1);
        }
    }
    get outputSlots() {
        return this.slots.filter(s => s.type === ShaderSlotType.Output);
    }
    get inputSlots() {
        return this.slots.filter(s => s.type === ShaderSlotType.Input);
    }
    getSlotWithSlotName(name) {
        return this.slots.find(s => s.displayName === name);
    }
    getOutputSlotWithSlotName(name) {
        return this.outputSlots.find(s => s.displayName === name);
    }
    getOutputVarName(idx) {
        return this.outputSlots[idx].varName;
    }
    getOutputVarDefine(idx) {
        return this.outputSlots[idx].varDefine;
    }
    getInputValue(idx) {
        return this.inputSlots[idx].slotValue;
    }
    generateCode() {
        return '';
    }
}
exports.ShaderNode = ShaderNode;
let _GlobalShaderSlotID_ = 0;
function resetGlobalShaderSlotID() {
    _GlobalShaderSlotID_ = 0;
}
exports.resetGlobalShaderSlotID = resetGlobalShaderSlotID;
var ShaderSlotType;
(function (ShaderSlotType) {
    ShaderSlotType[ShaderSlotType["Input"] = 0] = "Input";
    ShaderSlotType[ShaderSlotType["Output"] = 1] = "Output";
})(ShaderSlotType = exports.ShaderSlotType || (exports.ShaderSlotType = {}));
class ShaderSlot {
    constructor(obj, node) {
        this.typeInfo = {};
        this.data = {};
        this.id = 0;
        this.globalID = 0;
        this.displayName = '';
        this.connectSlots = [];
        this.node = undefined;
        this.type = ShaderSlotType.Input;
        this._concretePrecision = -1;
        this.typeInfo = obj.typeInfo;
        this.data = utils_1.getJsonObject(obj.JSONnodeData);
        this.type = this.data.m_SlotType;
        this.node = node;
        this.id = this.data.m_Id;
        this.globalID = _GlobalShaderSlotID_++;
        this.displayName = this.data.m_DisplayName;
    }
    get connectSlot() {
        return this.connectSlots[0];
    }
    ;
    set connectSlot(v) {
        this.connectSlots.length = 0;
        if (v) {
            this.connectSlots[0] = v;
        }
    }
    get varName() {
        var _a;
        // console.log("this.displayName:", this.displayName)
        if ((_a = this.node) === null || _a === void 0 ? void 0 : _a.isPropertyNode) {
            return this.node.property.name;
        }
        return 'var_' + this.globalID;
    }
    get varDefine() {
        let name = utils_1.getPrecisionName(this.concretePrecision);
        if (name) {
            name += ' ';
        }
        return name + this.varName;
    }
    get defaultValue() {
        let defaultValue = this.data.m_Value;
        if (defaultValue == null) {
            return null;
        }
        let x = utils_1.getFloatString(defaultValue.x);
        let y = utils_1.getFloatString(defaultValue.y);
        let z = utils_1.getFloatString(defaultValue.z);
        let w = utils_1.getFloatString(defaultValue.w);
        let result = utils_1.getFloatString(defaultValue);
        if (typeof defaultValue === 'object') {
            if (defaultValue.w !== undefined) {
                result = `vec4(${x}, ${y}, ${z}, ${w})`;
            }
            else if (defaultValue.z !== undefined) {
                result = `vec3(${x}, ${y}, ${z})`;
            }
            else if (defaultValue.y !== undefined) {
                result = `vec2(${x}, ${y})`;
            }
        }
        return result;
    }
    getVectorPresitionIndexer(selfConcretePresition) {
        let value = ".x";
        if (selfConcretePresition === 1) {
            value = '.x';
        }
        else if (selfConcretePresition === 2) {
            value = '.xy';
        }
        else if (selfConcretePresition === 3) {
            value = '.xyz';
        }
        else if (selfConcretePresition === 4) {
            value = '.xyzw';
        }
        return value;
    }
    get slotValue() {
        let valueConretePresition = this.defaultConcretePrecision;
        let selfConcretePresition = this.concretePrecision;
        let defaultValue = this.data.m_Value;
        let x = utils_1.getValueElementStr(defaultValue, 0);
        let y = utils_1.getValueElementStr(defaultValue, 1);
        let z = utils_1.getValueElementStr(defaultValue, 2);
        let w = utils_1.getValueElementStr(defaultValue, 3);
        if (typeof defaultValue !== 'object') {
            x = utils_1.getFloatString(defaultValue);
        }
        let result = '{{value}}';
        if (selfConcretePresition === 2) {
            result = `vec2({{value}})`;
        }
        else if (selfConcretePresition === 3) {
            result = `vec3({{value}})`;
        }
        else if (selfConcretePresition === 4) {
            result = `vec4({{value}})`;
        }
        let value = '';
        if (!this.connectSlot) {
            valueConretePresition = utils_1.getValueConcretePrecision(defaultValue);
            let values = [x, y, z, w];
            let concreteValues = [];
            for (let i = 0; i < selfConcretePresition; i++) {
                concreteValues.push(values[i] === undefined ? 0 : values[i]);
            }
            value = concreteValues.join(', ');
        }
        else {
            valueConretePresition = this.connectSlot.concretePrecision;
            value = this.connectSlot.varName;
            if (selfConcretePresition !== valueConretePresition) {
                if (selfConcretePresition < valueConretePresition) {
                    if (selfConcretePresition === 1) {
                        value += '.x';
                    }
                    else if (selfConcretePresition === 2) {
                        value += '.xy';
                    }
                    else if (selfConcretePresition === 3) {
                        value += '.xyz';
                    }
                }
                else {
                    if (valueConretePresition !== 1) {
                        let dif = selfConcretePresition - valueConretePresition;
                        let baseValue = this.getVectorPresitionIndexer(valueConretePresition);
                        let difValues = [];
                        for (let i = 0; i < dif; i++) {
                            difValues.push('0.');
                        }
                        value += baseValue + ', ' + difValues.join(', ');
                    }
                    // if (dif === 1) {
                    //     value += `, ${x}`;
                    // }
                    // else if (dif === 2) {
                    //     value += `, ${x}, ${y}`;
                    // }
                    // else if (dif === 3) {
                    //     value += `, ${x}, ${y}, ${z}`;
                    // }
                }
            }
        }
        result = result.replace('{{value}}', value);
        return result;
    }
    get defaultConcretePrecision() {
        let concretePrecision = 1;
        let value = this.data.m_Value;
        if (typeof value === 'object') {
            if (value.w !== undefined) {
                concretePrecision = 4;
            }
            else if (value.z !== undefined) {
                concretePrecision = 3;
            }
            else if (value.y !== undefined) {
                concretePrecision = 2;
            }
        }
        return concretePrecision;
    }
    get concretePrecision() {
        var _a;
        if (this._concretePrecision === -1) {
            let value = this.data.m_Value;
            if (value === undefined) {
                if ((_a = this.node) === null || _a === void 0 ? void 0 : _a.isPropertyNode) {
                    value = this.node.property.data.m_Value;
                }
            }
            if (value === undefined) {
                console.error('Slot Value is undefined, concrete precision maybe wrong.');
            }
            this._concretePrecision = utils_1.getValueConcretePrecision(value);
        }
        return this._concretePrecision;
    }
}
exports.ShaderSlot = ShaderSlot;
class ShaderEdgeSlot {
    constructor() {
        this.id = 0;
        this.nodeUuid = '';
    }
    set(data) {
        this.id = data.m_SlotId;
        this.nodeUuid = data.m_NodeGUIDSerialized;
    }
}
exports.ShaderEdgeSlot = ShaderEdgeSlot;
class ShaderEdge {
    constructor(data) {
        this.type = {};
        this.data = {};
        this.input = new ShaderEdgeSlot;
        this.output = new ShaderEdgeSlot;
        this.type = data.typeInfo;
        this.data = utils_1.getJsonObject(data.JSONnodeData);
        this.input.set(this.data.m_InputSlot);
        this.output.set(this.data.m_OutputSlot);
    }
}
exports.ShaderEdge = ShaderEdge;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYmFzZS5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uL3NvdXJjZS9wYW5lbC9vcGVyYXRpb24vYmFzZS50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7QUFBQSxtQ0FBMEk7QUFFMUksaUNBQXlFO0FBRXpFLE1BQWEsYUFBYTtJQU90QixZQUFZLEdBQVE7UUFOcEIsU0FBSSxHQUFHLEVBQUUsQ0FBQztRQUNWLFNBQUksR0FBUSxFQUFFLENBQUE7UUFFZCxTQUFJLEdBQUcsRUFBRSxDQUFDO1FBQ1YsU0FBSSxHQUFzQixJQUFJLENBQUM7UUFHM0IsSUFBSSxDQUFDLElBQUksR0FBRyxHQUFHLENBQUMsSUFBSSxDQUFDO1FBQ3JCLElBQUksQ0FBQyxJQUFJLEdBQUcscUJBQWEsQ0FBQyxHQUFHLENBQUMsWUFBWSxDQUFDLENBQUM7UUFFNUMsSUFBSSxDQUFDLElBQUksR0FBRyxJQUFJLENBQUMsSUFBSSxDQUFDLE1BQU0sQ0FBQztRQUM3QixJQUFJLENBQUMsSUFBSSxHQUFHLElBQUksQ0FBQyxJQUFJLENBQUMsT0FBTyxDQUFDLElBQUksRUFBRSxHQUFHLENBQUMsQ0FBQztJQUM3QyxDQUFDO0lBRUQsSUFBSSxZQUFZO1FBQ1osT0FBTyxJQUFJLENBQUMsSUFBSSxDQUFDLE9BQU8sQ0FBQztJQUM3QixDQUFDO0lBRUQsSUFBSSxpQkFBaUI7UUFDakIsT0FBTyxpQ0FBeUIsQ0FBQyxJQUFJLENBQUMsWUFBWSxDQUFDLENBQUM7SUFDeEQsQ0FBQztDQUNKO0FBdEJELHNDQXNCQztBQUlELE1BQWEsVUFBVTtJQW1CbkIsNENBQTRDO0lBRTVDLFlBQVksSUFBUztRQXBCckIsU0FBSSxHQUFHLEVBQUUsQ0FBQztRQUNWLFNBQUksR0FBUSxFQUFFLENBQUE7UUFFZCxhQUFRLEdBQUcsQ0FBQyxDQUFDO1FBQ2IsU0FBSSxHQUFHLEVBQUUsQ0FBQztRQUNWLFVBQUssR0FBaUIsRUFBRSxDQUFDO1FBQ3pCLGFBQVEsR0FBNEIsSUFBSSxHQUFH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QUksQ0FBQyxRQUFRLENBQUM7UUFDeEIsSUFBSSxDQUFDLFFBQVEsR0FBRyxJQUFJLENBQUMsb0JBQW9CLENBQUM7SUFDOUMsQ0FBQztDQUNKO0FBUkQsd0NBUUM7QUFFRCxNQUFhLFVBQVU7SUFPbkIsWUFBWSxJQUFTO1FBTnJCLFNBQUksR0FBRyxFQUFFLENBQUM7UUFDVixTQUFJLEdBQVEsRUFBRSxDQUFBO1FBRWQsVUFBSyxHQUFtQixJQUFJLGNBQWMsQ0FBQztRQUMzQyxXQUFNLEdBQW1CLElBQUksY0FBYyxDQUFDO1FBR3hDLElBQUksQ0FBQyxJQUFJLEdBQUcsSUFBSSxDQUFDLFFBQVEsQ0FBQztRQUMxQixJQUFJLENBQUMsSUFBSSxHQUFHLHFCQUFhLENBQUMsSUFBSSxDQUFDLFlBQVksQ0FBQyxDQUFDO1FBRTdDLElBQUksQ0FBQyxLQUFLLENBQUMsR0FBRyxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsV0FBVyxDQUFDLENBQUM7UUFDdEMsSUFBSSxDQUFDLE1BQU0sQ0FBQyxHQUFHLENBQUMsSUFBSSxDQUFDLElBQUksQ0FBQyxZQUFZLENBQUMsQ0FBQztJQUM1QyxDQUFDO0NBQ0o7QUFkRCxnQ0FjQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IGdldEpzb25PYmplY3QsIGdldEZsb2F0U3RyaW5nLCBnZXRWYWx1ZUVsZW1lbnQsIGdldFZhbHVlRWxlbWVudFN0ciwgZ2V0VmFsdWVDb25jcmV0ZVByZWNpc2lvbiwgZ2V0UHJlY2lzaW9uTmFtZSB9IGZyb20gXCIuL3V0aWxzXCI7XG5pbXBvcnQgeyByZWxhdGl2ZSB9IGZyb20gXCJwYXRoXCI7XG5pbXBvcnQgeyBDb25jcmV0ZVByZWNpc2lvblR5cGUsIFRleHR1cmVDb25jcmV0ZVByZWNpc2lvbiB9IGZyb20gXCIuL3R5cGVcIjtcblxuZXhwb3J0IGNsYXNzIFNoYWRlclByb3Blcnkge1xuICAgIHR5cGUgPSB7fTtcbiAgICBkYXRhOiBhbnkgPSB7fVxuXG4gICAgbmFtZSA9ICcnO1xuICAgIG5vZGU6IFNoYWRlck5vZGUgfCBudWxsID0gbnVsbDtcblxuICAgIGNvbnN0cnVjdG9yKG9iajogYW55KSB7XG4gICAgICAgIHRoaXMudHlwZSA9IG9iai50eXBlO1xuICAgICAgICB0aGlzLmRhdGEgPSBnZXRKc29uT2JqZWN0KG9iai5KU09Obm9kZURhdGEpO1xuXG4gICAgICAgIHRoaXMubmFtZSA9IHRoaXMuZGF0YS5tX05hbWU7XG4gICAgICAgIHRoaXMubmFtZSA9IHRoaXMubmFtZS5yZXBsYWNlKC8gL2csICdfJyk7XG4gICAgfVxuXG4gICAgZ2V0IGRlZmF1bHRWYWx1ZSgpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuZGF0YS5tX1ZhbHVlO1xuICAgIH1cblxuICAgIGdldCBjb25jcmV0ZVByZWNpc2lvbigpIHtcbiAgICAgICAgcmV0dXJuIGdldFZhbHVlQ29uY3JldGVQcmVjaXNpb24odGhpcy5kZWZhdWx0VmFsdWUpO1xuICAgIH1cbn1cblxuXG5cbmV4cG9ydCBjbGFzcyBTaGFkZXJOb2RlIHtcbiAgICB0eXBlID0ge307XG4gICAgZGF0YTogYW55ID0ge31cblxuICAgIHByaW9yaXR5ID0gMDtcbiAgICB1dWlkID0gJyc7XG4gICAgc2xvdHM6IFNoYWRlclNsb3RbXSA9IFtdO1xuICAgIHNsb3RzTWFwOiBNYXA8bnVtYmVyLCBTaGFkZXJTbG90PiA9IG5ldyBNYXA7XG5cbiAgICBkZXBzOiBTaGFkZXJOb2RlW10gPSBbXVxuXG4gICAgZGVwQ2h1bmtzOiBzdHJpbmdbXSA9IFtdXG4gICAgZGVwVmFyaW5nczogbnVtYmVyW10gPSBbXVxuXG4gICAgaXNNYXN0ZXJOb2RlID0gZmFsc2U7XG4gICAgaXNQcm9wZXJ0eU5vZGUgPSBmYWxzZTtcbiAgICBjb25jcmV0ZVByZWNpc2lvblR5cGUgPSBDb25jcmV0ZVByZWNpc2lvblR5cGUuQXV0b1NjYWxlO1xuICAgIGZpeGVkQ29uY3JldGVQcmVjaXNpb24gPSAwO1xuXG4gICAgLy8gc3ViZ3JhcGhOb2RlOiBTdWJHcmFwaE5vZGUgfCBudWxsID0gbnVsbDtcblxuICAgIGNvbnN0cnVjdG9yKGRhdGE6IGFueSkge1xuICAgICAgICB0aGlzLnR5cGUgPSBkYXRhLnR5cGVJbmZvO1xuICAgICAgICB0aGlzLmRhdGEgPSBnZXRKc29uT2JqZWN0KGRhdGEuSlNPTm5vZGVEYXRhKTtcblxuICAgICAgICB0aGlzLnV1aWQgPSB0aGlzLmRhdGEubV9HdWlkU2VyaWFsaXplZDtcbiAgICAgICAgdGhpcy5zbG90cyA9IHRoaXMuZGF0YS5tX1NlcmlhbGl6YWJsZVNsb3RzLm1hcChkID0+IHtcbiAgICAgICAgICAgIGxldCBzbG90ID0gbmV3IFNoYWRlclNsb3QoZCwgdGhpcyk7XG4gICAgICAgICAgICB0aGlzLnNsb3RzTWFwLnNldChzbG90LmlkLCBzbG90KTtcbiAgICAgICAgICAgIHJldHVybiBzbG90O1xuICAgICAgICB9KTtcbiAgICB9XG5cbiAgICBiZWZvcmVHZW5yZWF0ZUNvZGUoKSB7XG4gICAgfVxuXG4gICAgYWRkRGVwZW5kZW5jeShkZXApIHtcbiAgICAgICAgaWYgKGRlcCA9PT0gdGhpcykge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGlmICghdGhpcy5kZXBzLmluY2x1ZGVzKGRlcCkpIHtcbiAgICAgICAgICAgIHRoaXMuZGVwcy5wdXNoKGRlcCk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBjYWxjQ29uY3JldGVQcmVjaXNpb24oKSB7XG4gICAgICAgIGlmICh0aGlzLmZpeGVkQ29uY3JldGVQcmVjaXNpb24gPiAwKSB7XG4gICAgICAgICAgICB0aGlzLnNsb3RzLmZvckVhY2goc2xvdCA9PiB7XG4gICAgICAgICAgICAgICAgc2xvdC5fY29uY3JldGVQcmVjaXNpb24gPSB0aGlzLmZpeGVkQ29uY3JldGVQcmVjaXNpb247XG4gICAgICAgICAgICB9KVxuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLmNvbmNyZXRlUHJlY2lzaW9uVHlwZSAhPT0gQ29uY3JldGVQcmVjaXNpb25UeXBlLkZpeGVkKSB7XG4gICAgICAgICAgICBsZXQgZmluYWxQcmVjaXNpb246IG51bWJlciA9IDE7XG4gICAgICAgICAgICBpZiAodGhpcy5jb25jcmV0ZVByZWNpc2lvblR5cGUgPT09IENvbmNyZXRlUHJlY2lzaW9uVHlwZS5NaW4pIHtcbiAgICAgICAgICAgICAgICBmaW5hbFByZWNpc2lvbiA9IDk5OTtcbiAgICAgICAgICAgICAgICB0aGlzLmlucHV0U2xvdHMuZm9yRWFjaChzbG90ID0+IHtcbiAgICAgICAgICAgICAgICAgICAgbGV0IGNvbmNyZXRlUHJlY2lzaW9uID0gc2xvdC5jb25jcmV0ZVByZWNpc2lvbjtcbiAgICAgICAgICAgICAgICAgICAgaWYgKHNsb3QuY29ubmVjdFNsb3QpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbmNyZXRlUHJlY2lzaW9uID0gc2xvdC5jb25uZWN0U2xvdC5jb25jcmV0ZVByZWNpc2lvbjtcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICBmaW5hbFByZWNpc2lvbiA9IE1hdGgubWluKGZpbmFsUHJlY2lzaW9uLCBjb25jcmV0ZVByZWNpc2lvbik7XG4gICAgICAgICAgICAgICAgfSlcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGVsc2UgaWYgKHRoaXMuY29uY3JldGVQcmVjaXNpb25UeXBlID09PSBDb25jcmV0ZVByZWNpc2lvblR5cGUuTWF4KSB7XG4gICAgICAgICAgICAgICAgZmluYWxQcmVjaXNpb24gPSAtOTk5O1xuICAgICAgICAgICAgICAgIHRoaXMuaW5wdXRTbG90cy5mb3JFYWNoKHNsb3QgPT4ge1xuICAgICAgICAgICAgICAgICAgICBsZXQgY29uY3JldGVQcmVjaXNpb24gPSBzbG90LmNvbmNyZXRlUHJlY2lzaW9uO1xuICAgICAgICAgICAgICAgICAgICBpZiAoc2xvdC5jb25uZWN0U2xvdCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgY29uY3JldGVQcmVjaXNpb24gPSBzbG90LmNvbm5lY3RTbG90LmNvbmNyZXRlUHJlY2lzaW9uO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIGZpbmFsUHJlY2lzaW9uID0gTWF0aC5tYXgoZmluYWxQcmVjaXNpb24sIGNvbmNyZXRlUHJlY2lzaW9uKTtcbiAgICAgICAgICAgICAgICB9KVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSBpZiAodGhpcy5jb25jcmV0ZVByZWNpc2lvblR5cGUgPT09IENvbmNyZXRlUHJlY2lzaW9uVHlwZS5BdXRvU2NhbGUpIHtcbiAgICAgICAgICAgICAgICBmaW5hbFByZWNpc2lvbiA9IC05OTk7XG5cbiAgICAgICAgICAgICAgICBsZXQgZml0UHJlY2lzaW9uTWF4OiBudW1iZXIgfCB1bmRlZmluZWQgPSB1bmRlZmluZWRcbiAgICAgICAgICAgICAgICB0aGlzLmlucHV0U2xvdHMuZm9yRWFjaChzbG90ID0+IHtcbiAgICAgICAgICAgICAgICAgICAgbGV0IGNvbmNyZXRlUHJlY2lzaW9uID0gc2xvdC5jb25jcmV0ZVByZWNpc2lvbjtcbiAgICAgICAgICAgICAgICAgICAgaWYgKHNsb3QuY29ubmVjdFNsb3QpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbmNyZXRlUHJlY2lzaW9uID0gc2xvdC5jb25uZWN0U2xvdC5jb25jcmV0ZVByZWNpc2lvbjtcblxuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKGZpbmFsUHJlY2lzaW9uIDwgMCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGZpbmFsUHJlY2lzaW9uID0gY29uY3JldGVQcmVjaXNpb25cbiAgICAgICAgICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgaWYgKGNvbmNyZXRlUHJlY2lzaW9uID09IDEgfHwgZmluYWxQcmVjaXNpb24gPT0gMSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBmaW5hbFByZWNpc2lvbiA9IE1hdGgubWF4KGZpbmFsUHJlY2lzaW9uLCBjb25jcmV0ZVByZWNpc2lvbilcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBmaW5hbFByZWNpc2lvbiA9IE1hdGgubWluKGZpbmFsUHJlY2lzaW9uLCBjb25jcmV0ZVByZWNpc2lvbik7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKGZpdFByZWNpc2lvbk1heCA9PSBudWxsKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgZml0UHJlY2lzaW9uTWF4ID0gY29uY3JldGVQcmVjaXNpb25cbiAgICAgICAgICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgZml0UHJlY2lzaW9uTWF4ID0gTWF0aC5taW4oZml0UHJlY2lzaW9uTWF4LCBjb25jcmV0ZVByZWNpc2lvbik7XG4gICAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9KVxuXG4gICAgICAgICAgICAgICAgaWYgKGZpdFByZWNpc2lvbk1heCAhPSBudWxsKSB7XG4gICAgICAgICAgICAgICAgICAgIGZpbmFsUHJlY2lzaW9uID0gTWF0aC5taW4oZmluYWxQcmVjaXNpb24sIGZpdFByZWNpc2lvbk1heClcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbHNlIGlmICh0aGlzLmNvbmNyZXRlUHJlY2lzaW9uVHlwZSA9PT0gQ29uY3JldGVQcmVjaXNpb25UeXBlLlRleHR1cmUpIHtcbiAgICAgICAgICAgICAgICBmaW5hbFByZWNpc2lvbiA9IFRleHR1cmVDb25jcmV0ZVByZWNpc2lvbi5UZXh0dXJlMkQ7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgICAgICBjb25zb2xlLmVycm9yKCdOb3Qgc3VwcG9ydGVkIENvbmNyZXRlUHJlY2lzaW9uVHlwZSA6ICcgKyB0aGlzLmNvbmNyZXRlUHJlY2lzaW9uVHlwZSk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIHRoaXMuc2xvdHMuZm9yRWFjaChzbG90ID0+IHtcbiAgICAgICAgICAgICAgICBzbG90Ll9jb25jcmV0ZVByZWNpc2lvbiA9IGZpbmFsUHJlY2lzaW9uO1xuICAgICAgICAgICAgfSlcbiAgICAgICAgfVxuICAgIH1cblxuICAgIHNldFByaW9yaXR5KHByaW9yaXR5KSB7XG4gICAgICAgIHRoaXMucHJpb3JpdHkgPSBNYXRoLm1heChwcmlvcml0eSwgdGhpcy5wcmlvcml0eSk7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5kZXBzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICB0aGlzLmRlcHNbaV0uc2V0UHJpb3JpdHkodGhpcy5wcmlvcml0eSArIDEpO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgZ2V0IG91dHB1dFNsb3RzKCkge1xuICAgICAgICByZXR1cm4gdGhpcy5zbG90cy5maWx0ZXIocyA9PiBzLnR5cGUgPT09IFNoYWRlclNsb3RUeXBlLk91dHB1dCk7XG4gICAgfVxuXG4gICAgZ2V0IGlucHV0U2xvdHMoKSB7XG4gICAgICAgIHJldHVybiB0aGlzLnNsb3RzLmZpbHRlcihzID0+IHMudHlwZSA9PT0gU2hhZGVyU2xvdFR5cGUuSW5wdXQpO1xuICAgIH1cblxuICAgIGdldFNsb3RXaXRoU2xvdE5hbWUobmFtZSkge1xuICAgICAgICByZXR1cm4gdGhpcy5zbG90cy5maW5kKHMgPT4gcy5kaXNwbGF5TmFtZSA9PT0gbmFtZSk7XG4gICAgfVxuICAgIGdldE91dHB1dFNsb3RXaXRoU2xvdE5hbWUobmFtZSkge1xuICAgICAgICByZXR1cm4gdGhpcy5vdXRwdXRTbG90cy5maW5kKHMgPT4gcy5kaXNwbGF5TmFtZSA9PT0gbmFtZSk7XG4gICAgfVxuICAgIGdldE91dHB1dFZhck5hbWUoaWR4KSB7XG4gICAgICAgIHJldHVybiB0aGlzLm91dHB1dFNsb3RzW2lkeF0udmFyTmFtZTtcbiAgICB9XG4gICAgZ2V0T3V0cHV0VmFyRGVmaW5lKGlkeCkge1xuICAgICAgICByZXR1cm4gdGhpcy5vdXRwdXRTbG90c1tpZHhdLnZhckRlZmluZTtcbiAgICB9XG4gICAgZ2V0SW5wdXRWYWx1ZShpZHgpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuaW5wdXRTbG90c1tpZHhdLnNsb3RWYWx1ZTtcbiAgICB9XG5cbiAgICBnZW5lcmF0ZUNvZGUoKSB7XG4gICAgICAgIHJldHVybiAnJztcbiAgICB9XG59XG5cbmxldCBfR2xvYmFsU2hhZGVyU2xvdElEXyA9IDA7XG5leHBvcnQgZnVuY3Rpb24gcmVzZXRHbG9iYWxTaGFkZXJTbG90SUQoKSB7XG4gICAgX0dsb2JhbFNoYWRlclNsb3RJRF8gPSAwO1xufVxuXG5leHBvcnQgZW51bSBTaGFkZXJTbG90VHlwZSB7XG4gICAgSW5wdXQsXG4gICAgT3V0cHV0XG59XG5cbmV4cG9ydCBjbGFzcyBTaGFkZXJTbG90IHtcbiAgICB0eXBlSW5mbyA9IHt9O1xuICAgIGRhdGE6IGFueSA9IHt9XG5cbiAgICBpZCA9IDA7XG5cbiAgICBnbG9iYWxJRCA9IDA7XG4gICAgZGlzcGxheU5hbWUgPSAnJztcblxuICAgIGdldCBjb25uZWN0U2xvdCgpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuY29ubmVjdFNsb3RzWzBdO1xuICAgIH07XG4gICAgc2V0IGNvbm5lY3RTbG90KHYpIHtcbiAgICAgICAgdGhpcy5jb25uZWN0U2xvdHMubGVuZ3RoID0gMDtcbiAgICAgICAgaWYgKHYpIHtcbiAgICAgICAgICAgIHRoaXMuY29ubmVjdFNsb3RzWzBdID0gdjtcbiAgICAgICAgfVxuICAgIH1cbiAgICBjb25uZWN0U2xvdHM6IFNoYWRlclNsb3RbXSA9IFtdO1xuXG4gICAgbm9kZTogU2hhZGVyTm9kZSB8IHVuZGVmaW5lZCA9IHVuZGVmaW5lZDtcblxuICAgIHR5cGUgPSBTaGFkZXJTbG90VHlwZS5JbnB1dDtcblxuICAgIGNvbnN0cnVjdG9yKG9iajogYW55LCBub2RlOiBTaGFkZXJOb2RlKSB7XG4gICAgICAgIHRoaXMudHlwZUluZm8gPSBvYmoudHlwZUluZm87XG4gICAgICAgIHRoaXMuZGF0YSA9IGdldEpzb25PYmplY3Qob2JqLkpTT05ub2RlRGF0YSk7XG5cbiAgICAgICAgdGhpcy50eXBlID0gdGhpcy5kYXRhLm1fU2xvdFR5cGUgYXMgU2hhZGVyU2xvdFR5cGU7XG5cbiAgICAgICAgdGhpcy5ub2RlID0gbm9kZTtcblxuICAgICAgICB0aGlzLmlkID0gdGhpcy5kYXRhLm1fSWQ7XG4gICAgICAgIHRoaXMuZ2xvYmFsSUQgPSBfR2xvYmFsU2hhZGVyU2xvdElEXysrO1xuICAgICAgICB0aGlzLmRpc3BsYXlOYW1lID0gdGhpcy5kYXRhLm1fRGlzcGxheU5hbWU7XG4gICAgfVxuXG4gICAgZ2V0IHZhck5hbWUoKSB7XG4gICAgICAgIC8vIGNvbnNvbGUubG9nKFwidGhpcy5kaXNwbGF5TmFtZTpcIiwgdGhpcy5kaXNwbGF5TmFtZSlcbiAgICAgICAgaWYgKHRoaXMubm9kZT8uaXNQcm9wZXJ0eU5vZGUpIHtcbiAgICAgICAgICAgIHJldHVybiB0aGlzLm5vZGUucHJvcGVydHkubmFtZTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gJ3Zhcl8nICsgdGhpcy5nbG9iYWxJRDtcbiAgICB9XG5cbiAgICBnZXQgdmFyRGVmaW5lKCkge1xuICAgICAgICBsZXQgbmFtZSA9IGdldFByZWNpc2lvbk5hbWUodGhpcy5jb25jcmV0ZVByZWNpc2lvbik7XG4gICAgICAgIGlmIChuYW1lKSB7XG4gICAgICAgICAgICBuYW1lICs9ICcgJztcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gbmFtZSArIHRoaXMudmFyTmFtZTtcbiAgICB9XG5cbiAgICBnZXQgZGVmYXVsdFZhbHVlKCkge1xuICAgICAgICBsZXQgZGVmYXVsdFZhbHVlID0gdGhpcy5kYXRhLm1fVmFsdWU7XG5cbiAgICAgICAgaWYgKGRlZmF1bHRWYWx1ZSA9PSBudWxsKSB7XG4gICAgICAgICAgICByZXR1cm4gbnVsbFxuICAgICAgICB9XG5cbiAgICAgICAgbGV0IHggPSBnZXRGbG9hdFN0cmluZyhkZWZhdWx0VmFsdWUueCk7XG4gICAgICAgIGxldCB5ID0gZ2V0RmxvYXRTdHJpbmcoZGVmYXVsdFZhbHVlLnkpO1xuICAgICAgICBsZXQgeiA9IGdldEZsb2F0U3RyaW5nKGRlZmF1bHRWYWx1ZS56KTtcbiAgICAgICAgbGV0IHcgPSBnZXRGbG9hdFN0cmluZyhkZWZhdWx0VmFsdWUudyk7XG5cbiAgICAgICAgbGV0IHJlc3VsdCA9IGdldEZsb2F0U3RyaW5nKGRlZmF1bHRWYWx1ZSk7XG4gICAgICAgIGlmICh0eXBlb2YgZGVmYXVsdFZhbHVlID09PSAnb2JqZWN0Jykge1xuICAgICAgICAgICAgaWYgKGRlZmF1bHRWYWx1ZS53ICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgICAgICAgICByZXN1bHQgPSBgdmVjNCgke3h9LCAke3l9LCAke3p9LCAke3d9KWA7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBlbHNlIGlmIChkZWZhdWx0VmFsdWUueiAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICAgICAgcmVzdWx0ID0gYHZlYzMoJHt4fSwgJHt5fSwgJHt6fSlgO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSBpZiAoZGVmYXVsdFZhbHVlLnkgIT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgICAgIHJlc3VsdCA9IGB2ZWMyKCR7eH0sICR7eX0pYDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiByZXN1bHQ7XG4gICAgfVxuXG4gICAgcHJvdGVjdGVkIGdldFZlY3RvclByZXNpdGlvbkluZGV4ZXIoc2VsZkNvbmNyZXRlUHJlc2l0aW9uOiBudW1iZXIpOiBzdHJpbmcge1xuICAgICAgICBsZXQgdmFsdWUgPSBcIi54XCJcbiAgICAgICAgaWYgKHNlbGZDb25jcmV0ZVByZXNpdGlvbiA9PT0gMSkge1xuICAgICAgICAgICAgdmFsdWUgPSAnLngnO1xuICAgICAgICB9XG4gICAgICAgIGVsc2UgaWYgKHNlbGZDb25jcmV0ZVByZXNpdGlvbiA9PT0gMikge1xuICAgICAgICAgICAgdmFsdWUgPSAnLnh5JztcbiAgICAgICAgfVxuICAgICAgICBlbHNlIGlmIChzZWxmQ29uY3JldGVQcmVzaXRpb24gPT09IDMpIHtcbiAgICAgICAgICAgIHZhbHVlID0gJy54eXonO1xuICAgICAgICB9XG4gICAgICAgIGVsc2UgaWYgKHNlbGZDb25jcmV0ZVByZXNpdGlvbiA9PT0gNCkge1xuICAgICAgICAgICAgdmFsdWUgPSAnLnh5encnO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiB2YWx1ZVxuICAgIH1cblxuICAgIGdldCBzbG90VmFsdWUoKSB7XG4gICAgICAgIGxldCB2YWx1ZUNvbnJldGVQcmVzaXRpb24gPSB0aGlzLmRlZmF1bHRDb25jcmV0ZVByZWNpc2lvbjtcbiAgICAgICAgbGV0IHNlbGZDb25jcmV0ZVByZXNpdGlvbiA9IHRoaXMuY29uY3JldGVQcmVjaXNpb247XG4gICAgICAgIGxldCBkZWZhdWx0VmFsdWUgPSB0aGlzLmRhdGEubV9WYWx1ZTtcblxuICAgICAgICBsZXQgeCA9IGdldFZhbHVlRWxlbWVudFN0cihkZWZhdWx0VmFsdWUsIDApO1xuICAgICAgICBsZXQgeSA9IGdldFZhbHVlRWxlbWVudFN0cihkZWZhdWx0VmFsdWUsIDEpO1xuICAgICAgICBsZXQgeiA9IGdldFZhbHVlRWxlbWVudFN0cihkZWZhdWx0VmFsdWUsIDIpO1xuICAgICAgICBsZXQgdyA9IGdldFZhbHVlRWxlbWVudFN0cihkZWZhdWx0VmFsdWUsIDMpO1xuXG4gICAgICAgIGlmICh0eXBlb2YgZGVmYXVsdFZhbHVlICE9PSAnb2JqZWN0Jykge1xuICAgICAgICAgICAgeCA9IGdldEZsb2F0U3RyaW5nKGRlZmF1bHRWYWx1ZSk7XG4gICAgICAgIH1cblxuXG4gICAgICAgIGxldCByZXN1bHQgPSAne3t2YWx1ZX19JztcbiAgICAgICAgaWYgKHNlbGZDb25jcmV0ZVByZXNpdGlvbiA9PT0gMikge1xuICAgICAgICAgICAgcmVzdWx0ID0gYHZlYzIoe3t2YWx1ZX19KWBcbiAgICAgICAgfVxuICAgICAgICBlbHNlIGlmIChzZWxmQ29uY3JldGVQcmVzaXRpb24gPT09IDMpIHtcbiAgICAgICAgICAgIHJlc3VsdCA9IGB2ZWMzKHt7dmFsdWV9fSlgXG4gICAgICAgIH1cbiAgICAgICAgZWxzZSBpZiAoc2VsZkNvbmNyZXRlUHJlc2l0aW9uID09PSA0KSB7XG4gICAgICAgICAgICByZXN1bHQgPSBgdmVjNCh7e3ZhbHVlfX0pYFxuICAgICAgICB9XG4gICAgICAgIGxldCB2YWx1ZSA9ICcnO1xuXG4gICAgICAgIGlmICghdGhpcy5jb25uZWN0U2xvdCkge1xuICAgICAgICAgICAgdmFsdWVDb25yZXRlUHJlc2l0aW9uID0gZ2V0VmFsdWVDb25jcmV0ZVByZWNpc2lvbihkZWZhdWx0VmFsdWUpO1xuXG4gICAgICAgICAgICBsZXQgdmFsdWVzID0gW3gsIHksIHosIHddO1xuICAgICAgICAgICAgbGV0IGNvbmNyZXRlVmFsdWVzOiBhbnlbXSA9IFtdO1xuICAgICAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzZWxmQ29uY3JldGVQcmVzaXRpb247IGkrKykge1xuICAgICAgICAgICAgICAgIGNvbmNyZXRlVmFsdWVzLnB1c2godmFsdWVzW2ldID09PSB1bmRlZmluZWQgPyAwIDogdmFsdWVzW2ldKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHZhbHVlID0gY29uY3JldGVWYWx1ZXMuam9pbignLCAnKVxuICAgICAgICB9XG4gICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgdmFsdWVDb25yZXRlUHJlc2l0aW9uID0gdGhpcy5jb25uZWN0U2xvdC5jb25jcmV0ZVByZWNpc2lvbjtcblxuICAgICAgICAgICAgdmFsdWUgPSB0aGlzLmNvbm5lY3RTbG90LnZhck5hbWU7XG4gICAgICAgICAgICBpZiAoc2VsZkNvbmNyZXRlUHJlc2l0aW9uICE9PSB2YWx1ZUNvbnJldGVQcmVzaXRpb24pIHtcbiAgICAgICAgICAgICAgICBpZiAoc2VsZkNvbmNyZXRlUHJlc2l0aW9uIDwgdmFsdWVDb25yZXRlUHJlc2l0aW9uKSB7XG4gICAgICAgICAgICAgICAgICAgIGlmIChzZWxmQ29uY3JldGVQcmVzaXRpb24gPT09IDEpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHZhbHVlICs9ICcueCc7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgZWxzZSBpZiAoc2VsZkNvbmNyZXRlUHJlc2l0aW9uID09PSAyKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICB2YWx1ZSArPSAnLnh5JztcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICBlbHNlIGlmIChzZWxmQ29uY3JldGVQcmVzaXRpb24gPT09IDMpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHZhbHVlICs9ICcueHl6JztcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKHZhbHVlQ29ucmV0ZVByZXNpdGlvbiAhPT0gMSkge1xuICAgICAgICAgICAgICAgICAgICAgICAgbGV0IGRpZiA9IHNlbGZDb25jcmV0ZVByZXNpdGlvbiAtIHZhbHVlQ29ucmV0ZVByZXNpdGlvbjtcbiAgICAgICAgICAgICAgICAgICAgICAgIGxldCBiYXNlVmFsdWUgPSB0aGlzLmdldFZlY3RvclByZXNpdGlvbkluZGV4ZXIodmFsdWVDb25yZXRlUHJlc2l0aW9uKVxuICAgICAgICAgICAgICAgICAgICAgICAgbGV0IGRpZlZhbHVlczogYW55W10gPSBbXVxuICAgICAgICAgICAgICAgICAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBkaWY7IGkrKykge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGRpZlZhbHVlcy5wdXNoKCcwLicpO1xuICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICAgICAgdmFsdWUgKz0gYmFzZVZhbHVlICsgJywgJyArIGRpZlZhbHVlcy5qb2luKCcsICcpXG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgLy8gaWYgKGRpZiA9PT0gMSkge1xuICAgICAgICAgICAgICAgICAgICAvLyAgICAgdmFsdWUgKz0gYCwgJHt4fWA7XG4gICAgICAgICAgICAgICAgICAgIC8vIH1cbiAgICAgICAgICAgICAgICAgICAgLy8gZWxzZSBpZiAoZGlmID09PSAyKSB7XG4gICAgICAgICAgICAgICAgICAgIC8vICAgICB2YWx1ZSArPSBgLCAke3h9LCAke3l9YDtcbiAgICAgICAgICAgICAgICAgICAgLy8gfVxuICAgICAgICAgICAgICAgICAgICAvLyBlbHNlIGlmIChkaWYgPT09IDMpIHtcbiAgICAgICAgICAgICAgICAgICAgLy8gICAgIHZhbHVlICs9IGAsICR7eH0sICR7eX0sICR7en1gO1xuICAgICAgICAgICAgICAgICAgICAvLyB9XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgcmVzdWx0ID0gcmVzdWx0LnJlcGxhY2UoJ3t7dmFsdWV9fScsIHZhbHVlKTtcblxuICAgICAgICByZXR1cm4gcmVzdWx0O1xuICAgIH1cblxuICAgIGdldCBkZWZhdWx0Q29uY3JldGVQcmVjaXNpb24oKSB7XG4gICAgICAgIGxldCBjb25jcmV0ZVByZWNpc2lvbiA9IDE7XG5cbiAgICAgICAgbGV0IHZhbHVlID0gdGhpcy5kYXRhLm1fVmFsdWU7XG4gICAgICAgIGlmICh0eXBlb2YgdmFsdWUgPT09ICdvYmplY3QnKSB7XG4gICAgICAgICAgICBpZiAodmFsdWUudyAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICAgICAgY29uY3JldGVQcmVjaXNpb24gPSA0O1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSBpZiAodmFsdWUueiAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICAgICAgY29uY3JldGVQcmVjaXNpb24gPSAzO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZWxzZSBpZiAodmFsdWUueSAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgICAgICAgY29uY3JldGVQcmVjaXNpb24gPSAyO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIGNvbmNyZXRlUHJlY2lzaW9uO1xuICAgIH1cblxuICAgIF9jb25jcmV0ZVByZWNpc2lvbiA9IC0xO1xuICAgIGdldCBjb25jcmV0ZVByZWNpc2lvbigpIHtcbiAgICAgICAgaWYgKHRoaXMuX2NvbmNyZXRlUHJlY2lzaW9uID09PSAtMSkge1xuICAgICAgICAgICAgbGV0IHZhbHVlID0gdGhpcy5kYXRhLm1fVmFsdWU7XG4gICAgICAgICAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgICAgIGlmICh0aGlzLm5vZGU/LmlzUHJvcGVydHlOb2RlKSB7XG4gICAgICAgICAgICAgICAgICAgIHZhbHVlID0gdGhpcy5ub2RlLnByb3BlcnR5LmRhdGEubV9WYWx1ZTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ1Nsb3QgVmFsdWUgaXMgdW5kZWZpbmVkLCBjb25jcmV0ZSBwcmVjaXNpb24gbWF5YmUgd3JvbmcuJyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB0aGlzLl9jb25jcmV0ZVByZWNpc2lvbiA9IGdldFZhbHVlQ29uY3JldGVQcmVjaXNpb24odmFsdWUpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiB0aGlzLl9jb25jcmV0ZVByZWNpc2lvbjtcbiAgICB9XG59XG5cbmV4cG9ydCBjbGFzcyBTaGFkZXJFZGdlU2xvdCB7XG4gICAgaWQgPSAwO1xuICAgIG5vZGVVdWlkID0gJyc7XG5cbiAgICBzZXQoZGF0YTogYW55KSB7XG4gICAgICAgIHRoaXMuaWQgPSBkYXRhLm1fU2xvdElkO1xuICAgICAgICB0aGlzLm5vZGVVdWlkID0gZGF0YS5tX05vZGVHVUlEU2VyaWFsaXplZDtcbiAgICB9XG59XG5cbmV4cG9ydCBjbGFzcyBTaGFkZXJFZGdlIHtcbiAgICB0eXBlID0ge307XG4gICAgZGF0YTogYW55ID0ge31cblxuICAgIGlucHV0OiBTaGFkZXJFZGdlU2xvdCA9IG5ldyBTaGFkZXJFZGdlU2xvdDtcbiAgICBvdXRwdXQ6IFNoYWRlckVkZ2VTbG90ID0gbmV3IFNoYWRlckVkZ2VTbG90O1xuXG4gICAgY29uc3RydWN0b3IoZGF0YTogYW55KSB7XG4gICAgICAgIHRoaXMudHlwZSA9IGRhdGEudHlwZUluZm87XG4gICAgICAgIHRoaXMuZGF0YSA9IGdldEpzb25PYmplY3QoZGF0YS5KU09Obm9kZURhdGEpO1xuXG4gICAgICAgIHRoaXMuaW5wdXQuc2V0KHRoaXMuZGF0YS5tX0lucHV0U2xvdCk7XG4gICAgICAgIHRoaXMub3V0cHV0LnNldCh0aGlzLmRhdGEubV9PdXRwdXRTbG90KTtcbiAgICB9XG59Il19