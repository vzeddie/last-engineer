# Headless portability probe. Read the same content as the browser model.
extends SceneTree

func _init() -> void:
	var path := OS.get_cmdline_user_args()[0]
	var catalog: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(path))
	var results := {}
	for profile in catalog.profiles:
		results[profile] = {}
		for layer in catalog.profiles[profile]:
			var hardware: Dictionary = catalog.profiles[profile][layer]
			var steps := []
			var kit: Array = catalog.starter.duplicate()
			var rewards := [""]
			for tool in catalog.tools:
				if tool not in kit:
					rewards.append(tool)
			for reward in rewards:
				if reward != "":
					kit.append(reward)
				var visible := {}
				for id in hardware:
					var drive: String = hardware[id]
					var available := false
					for tool in kit:
						if drive in catalog.tools[tool]:
							available = true
					visible[id] = [catalog.labels[drive], available]
				steps.append(visible)
			results[profile][layer] = steps
	print(JSON.stringify(results))
	quit()
