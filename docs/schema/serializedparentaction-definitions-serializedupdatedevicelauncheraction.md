# SerializedUpdateDeviceLauncherAction Schema

```txt
https://timelimit.io/SerializedParentAction#/definitions/SerializedUpdateDeviceLauncherAction
```



| Abstract            | Extensible | Status         | Identifiable | Custom Properties | Additional Properties | Access Restrictions | Defined In                                                                                        |
| :------------------ | :--------- | :------------- | :----------- | :---------------- | :-------------------- | :------------------ | :------------------------------------------------------------------------------------------------ |
| Can be instantiated | No         | Unknown status | No           | Forbidden         | Forbidden             | none                | [SerializedParentAction.schema.json\*](SerializedParentAction.schema.json "open original schema") |

## SerializedUpdateDeviceLauncherAction Type

`object` ([SerializedUpdateDeviceLauncherAction](serializedparentaction-definitions-serializedupdatedevicelauncheraction.md))

# SerializedUpdateDeviceLauncherAction Properties

| Property                    | Type     | Required | Nullable       | Defined by                                                                                                                                                                                                                                         |
| :-------------------------- | :------- | :------- | :------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [type](#type)               | `string` | Required | cannot be null | [SerializedParentAction](serializedparentaction-definitions-serializedupdatedevicelauncheraction-properties-type.md "https://timelimit.io/SerializedParentAction#/definitions/SerializedUpdateDeviceLauncherAction/properties/type")               |
| [deviceId](#deviceid)       | `string` | Required | cannot be null | [SerializedParentAction](serializedparentaction-definitions-serializedupdatedevicelauncheraction-properties-deviceid.md "https://timelimit.io/SerializedParentAction#/definitions/SerializedUpdateDeviceLauncherAction/properties/deviceId")       |
| [packageName](#packagename) | `string` | Required | cannot be null | [SerializedParentAction](serializedparentaction-definitions-serializedupdatedevicelauncheraction-properties-packagename.md "https://timelimit.io/SerializedParentAction#/definitions/SerializedUpdateDeviceLauncherAction/properties/packageName") |

## type



`type`

* is required

* Type: `string`

* cannot be null

* defined in: [SerializedParentAction](serializedparentaction-definitions-serializedupdatedevicelauncheraction-properties-type.md "https://timelimit.io/SerializedParentAction#/definitions/SerializedUpdateDeviceLauncherAction/properties/type")

### type Type

`string`

### type Constraints

**enum**: the value of this property must be equal to one of the following values:

| Value                      | Explanation |
| :------------------------- | :---------- |
| `"UPDATE_DEVICE_LAUNCHER"` |             |

## deviceId



`deviceId`

* is required

* Type: `string`

* cannot be null

* defined in: [SerializedParentAction](serializedparentaction-definitions-serializedupdatedevicelauncheraction-properties-deviceid.md "https://timelimit.io/SerializedParentAction#/definitions/SerializedUpdateDeviceLauncherAction/properties/deviceId")

### deviceId Type

`string`

## packageName



`packageName`

* is required

* Type: `string`

* cannot be null

* defined in: [SerializedParentAction](serializedparentaction-definitions-serializedupdatedevicelauncheraction-properties-packagename.md "https://timelimit.io/SerializedParentAction#/definitions/SerializedUpdateDeviceLauncherAction/properties/packageName")

### packageName Type

`string`
