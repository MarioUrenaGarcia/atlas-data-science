---
id: validacion-cruzada-estratificada
titulo: Validación cruzada estratificada
titulo_en: Stratified cross-validation
alias:
  - k-fold estratificado
  - partición estratificada
modulo: 13
submodulo: '13.2'
orden: 27
nivel: basico
prerrequisitos:
  - validacion-cruzada-k-fold
relaciones:
  - tipo: relacionado
    id: validacion-cruzada-por-grupos
etiquetas:
  - clases desbalanceadas
  - pliegues
  - proporción de clases
  - muestreo estratificado
  - clasificación
resumen: >
  Variante de la validación cruzada que reparte cada clase por separado entre los pliegues, para que todos
  conserven la proporción de clases del conjunto completo. Evita pliegues sin casos de la clase rara.
formula: '|F_j \cap C_c| \approx \frac{|C_c|}{k} \quad \text{para cada clase } c \text{ y cada pliegue } j'
visualizacion:
  componente: CrossValidationViz
  parametros:
    modo: estratificada
    valores:
      k: 5
      n: 60
      prevalencia: 0.1
      estratificar: 0
    casos:
      - nombre: 'Detección de una enfermedad rara'
        descripcion: 'Con 6 pacientes enfermos entre 60 y pliegues al azar, cerca de 86 % de las particiones deja algún pliegue sin enfermos.'
        valores: {k: 5, n: 60, prevalencia: 0.1, estratificar: 0}
      - nombre: 'Con estratificación'
        descripcion: 'Estratificando, los 6 enfermos se reparten 2, 1, 1, 1 y 1: ningún pliegue queda sin positivos.'
        valores: {k: 5, n: 60, prevalencia: 0.1, estratificar: 1}
      - nombre: 'Clase todavía más rara'
        descripcion: 'Con 3 enfermos y 5 pliegues, ni estratificando se puede poner uno en cada pliegue; conviene usar menos pliegues.'
        valores: {k: 5, n: 60, prevalencia: 0.05, estratificar: 1}
referencias:
  - clave: james-isl
  - clave: lohr
publicado: true
---

## Intuición

Un estudio tiene 60 pacientes y solo 6 tienen la enfermedad que se quiere detectar. Si se hacen 5 pliegues al azar, cada uno debería tener cerca de 1.2 enfermos, pero el azar puede dejar un pliegue con 3 y otro con ninguno. En el pliegue sin enfermos, la sensibilidad ni siquiera se puede calcular, y los modelos entrenados sin ese pliegue ven más enfermos de lo normal. La estimación final sale más ruidosa de lo necesario.

La validación cruzada estratificada reparte las clases por separado. Primero toma a los 6 enfermos y los distribuye entre los 5 pliegues; luego hace lo mismo con los 54 sanos. Así, cada pliegue tiene la misma proporción de enfermos que el conjunto completo, salvo el redondeo, y todos los modelos se entrenan y evalúan en condiciones parecidas.

Es la misma idea que el muestreo estratificado en encuestas: cuando hay grupos de tamaño muy distinto, se controla cuántos casos de cada grupo entran en cada muestra en lugar de dejarlo al azar.

## Definición

:::definicion[Validación cruzada estratificada]
Sean $C_1, \dots, C_K$ los conjuntos de índices de cada clase. Para cada clase, sus índices se ordenan al azar y se reparten de forma cíclica entre los $k$ pliegues. El resultado son pliegues $F_1, \dots, F_k$ con
$$
|F_j \cap C_c| \in \Big\{\Big\lfloor \frac{|C_c|}{k} \Big\rfloor, \Big\lceil \frac{|C_c|}{k} \Big\rceil\Big\}
$$
para cada clase $c$ y cada pliegue $j$. Después se procede como en la validación cruzada k-fold.
:::

:::nota[Qué representa cada elemento]
- $C_c$ = los pacientes de la clase $c$, por ejemplo los enfermos.
- $F_j \cap C_c$ = los enfermos que caen en el pliegue $j$.
- La condición = cada pliegue recibe la parte que le toca de cada clase.
:::

:::nota[Qué hace cada parámetro]
- **Estratificar:** si se activa, los positivos se reparten de forma pareja y ningún pliegue queda vacío de positivos mientras haya al menos $k$.
- **$\pi$, proporción de la clase rara:** si disminuye, aumenta el riesgo de pliegues sin positivos con pliegues al azar.
- **$k$, pliegues:** si aumenta con pocos positivos, cada pliegue tiene menos y el riesgo crece; si $k$ supera al número de positivos, ni la estratificación evita pliegues vacíos.
:::

:::nota[Qué significa cada símbolo]
- $K$: número de clases; $C_c$: índices de la clase $c$; $k$: número de pliegues; $F_j$: pliegue $j$.
- $\lfloor \cdot \rfloor$, $\lceil \cdot \rceil$: redondeo hacia abajo y hacia arriba.
:::

## Cómo usar la visualización

Cada fila es un pliegue y cada columna un paciente; la franja inferior marca en negro a los enfermos. Las barras de la derecha dan la proporción de enfermos de cada pliegue. Cada paso de la reproducción hace una partición nueva, y el panel cuenta en cuántas particiones algún pliegue quedó sin enfermos. El interruptor activa la estratificación.

Sin estratificar, agrega 100 particiones y lee el porcentaje con pliegues vacíos. Activa la estratificación y observa que las barras quedan lo más parejas posible: un pliegue con 2 enfermos y cuatro con 1. Baja la proporción a 0.05 y observa qué pasa con 3 enfermos y 5 pliegues.

## Ejemplo

Hay 60 pacientes, 6 enfermos, y se usan $k = 5$ pliegues de 12.

1. Esperado por pliegue: $6/5 = 1.2$ enfermos.
2. Estratificado: los 6 enfermos se reparten en ciclo, 2, 1, 1, 1 y 1; los 54 sanos continúan el ciclo donde quedó, 10, 11, 11, 11 y 11. Todos los pliegues quedan de 12.
3. Al azar: cada enfermo cae en cualquier pliegue; la probabilidad de que un pliegue concreto quede sin enfermos es aproximadamente $(4/5)^{6} \approx 0.26$.
4. Por eso, en la mayoría de las particiones al azar, cerca de 86 %, algún pliegue no tiene enfermos.
5. En ese pliegue, la sensibilidad es $0/0$: no se puede calcular, y la métrica promedio pierde un término.

:::figura[Con estratificación: las barras de proporción de enfermos quedan lo más parejas posible, con 2 enfermos en un pliegue y 1 en cada uno de los otros cuatro, y ninguna partición deja un pliegue vacío.]{componente="CrossValidationViz"}
```yaml
modo: estratificada
valores:
  k: 5
  n: 60
  prevalencia: 0.1
  estratificar: 1
```
:::

## Propiedades

- **Proporciones constantes:** cada pliegue conserva la proporción de clases, salvo diferencias de redondeo.
- **Menor varianza:** al quitar la variación en la composición de los pliegues, la estimación del error varía menos.
- **Límite:** si una clase tiene menos casos que pliegues, algunos pliegues quedarán sin ella aun estratificando.
- **También en regresión:** se puede estratificar por intervalos de la variable respuesta.
- **Compatible con grupos:** existen versiones que estratifican y respetan grupos a la vez.

:::figura[Clase todavía más rara: con 3 enfermos y 5 pliegues, aun estratificando dos pliegues quedan sin enfermos en cada partición.]{componente="CrossValidationViz"}
```yaml
modo: estratificada
valores:
  k: 5
  n: 60
  prevalencia: 0.05
  estratificar: 1
```
:::

## Errores comunes

- **No estratificar con clases raras.** La estimación del error, y sobre todo de la sensibilidad, se vuelve muy ruidosa.
- **Usar más pliegues que casos de la clase rara.** Algunos pliegues quedan sin ella sin importar el método.
- **Creer que la estratificación corrige el desbalance.** Solo reparte; el modelo sigue entrenándose con la misma proporción de clases.
- **Estratificar cuando hay grupos.** Si varios casos son del mismo paciente, hay que respetar los grupos además de las clases.

:::figura[Sin estratificar, con más pliegues: con 10 pliegues y 6 enfermos, toda partición deja al menos cuatro pliegues sin enfermos.]{componente="CrossValidationViz"}
```yaml
modo: estratificada
valores:
  k: 10
  n: 60
  prevalencia: 0.1
  estratificar: 0
```
:::

## Conexiones

Es una variante de la [[validacion-cruzada-k-fold]] para clases desbalanceadas y se relaciona con la [[validacion-cruzada-por-grupos]], que controla otra estructura de los datos. Aplica a la partición la idea del muestreo estratificado. Su importancia crece con métricas que dependen de la clase rara, como la [[sensibilidad-o-recall|sensibilidad]].

## Formulario

:::formula[Reparto estratificado]
$$
|F_j \cap C_c| \in \Big\{\Big\lfloor \frac{|C_c|}{k} \Big\rfloor, \Big\lceil \frac{|C_c|}{k} \Big\rceil\Big\}
$$

- $C_c$: casos de la clase $c$; $F_j$: pliegue $j$; $k$: número de pliegues.
:::

:::formula[Probabilidad de un pliegue sin la clase rara]
$$
P(\text{pliegue } j \text{ sin positivos}) \approx \Big(1 - \frac{1}{k}\Big)^{m}
$$

- $m$: número de positivos repartidos al azar; aproximación que trata cada positivo como independiente.
:::
