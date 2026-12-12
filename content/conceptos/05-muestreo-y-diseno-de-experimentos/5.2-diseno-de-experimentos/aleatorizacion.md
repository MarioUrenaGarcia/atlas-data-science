---
id: aleatorizacion
titulo: Aleatorización
titulo_en: Randomization
alias:
  - asignación aleatoria
  - sorteo de tratamientos
modulo: 5
submodulo: '5.2'
orden: 4
nivel: intermedio
prerrequisitos:
  - tratamiento-y-grupo-de-control
relaciones:
  - tipo: contrasta
    id: estudios-observacionales-vs-experimentales
  - tipo: relacionado
    id: muestreo-aleatorio-simple
etiquetas:
  - asignación del tratamiento
  - sesgo
  - inferencia causal
  - distribución de aleatorización
resumen: >
  Asignar los tratamientos a las unidades experimentales mediante un sorteo. Así ninguna característica
  de las unidades, medida o no, puede favorecer sistemáticamente a un tratamiento, y la variación del
  azar se puede cuantificar.
formula: 'P(\text{asignación } a) = \frac{1}{\binom{N}{n_1,\,\dots,\,n_t}} \quad\text{para cada asignación } a \text{ con } n_j \text{ unidades por tratamiento}'
visualizacion:
  componente: FieldExperiment
  parametros:
    diseno: dca
    disenos: [dca, sistematico]
    comparar: sistematico
    filas: 4
    columnas: 8
    tratamientos:
      - nombre: Sin bioestimulante
        efecto: 0
      - nombre: Bioestimulante
        efecto: 0.5
    gradiente:
      filas: 0.3
      columnas: 2
    ruido: 0.3
    base: 6
    variable: Rendimiento de jitomate
    unidad: kg por planta
    nombreUnidad: Parcela
    nombreColumna: Parcela
    repeticiones: 300
referencias:
  - clave: montgomery-doe
    capitulo: '1'
publicado: true
---

## Intuición

En un invernadero, la luz entra por el lado oriente y las plantas de ese lado rinden más. Si un agrónomo pone el bioestimulante en las 16 parcelas de la derecha y deja sin él las 16 de la izquierda, el resultado mezclará el efecto del producto con el efecto de la luz. No es mala fe: es que al decidir a mano, cualquier orden (por cercanía a la puerta, por comodidad para regar, por intuición de dónde "se nota más") puede coincidir con algo que también afecta el rendimiento.

La **aleatorización** quita esa decisión a las personas y se la da a un sorteo. Cada parcela tiene la misma oportunidad de recibir el bioestimulante, así que la luz, la humedad y cualquier otra diferencia entre parcelas se reparten entre los dos grupos sin favorecer a ninguno. Además, como el sorteo es conocido, se puede calcular cuánto varían las conclusiones de una asignación a otra: la incertidumbre del experimento deja de ser una sospecha y se vuelve un número.

## Definición

:::definicion[Aleatorización]
Dados $N$ unidades experimentales y $t$ tratamientos con $n_1, \dots, n_t$ unidades cada uno, la **aleatorización completa** elige una de las asignaciones posibles con probabilidad uniforme:
$$
P(\text{asignación } a) = \frac{1}{\binom{N}{n_1,\,\dots,\,n_t}}, \qquad \binom{N}{n_1,\,\dots,\,n_t} = \frac{N!}{n_1!\cdots n_t!}.
$$
En la práctica se obtiene ordenando las unidades según una permutación aleatoria y asignando los primeros $n_1$ lugares al tratamiento 1, los siguientes $n_2$ al tratamiento 2, y así sucesivamente.
:::

Si $f_i$ es la característica de la unidad $i$ que influye en la respuesta (fertilidad, edad, habilidad), bajo aleatorización cada unidad recibe el tratamiento $j$ con probabilidad $n_j/N$, y por eso
$$
\mathbb{E}[\bar{f}_j] = \bar{F} \quad \text{para todo } j,
$$
de modo que la diferencia de medias entre tratamientos es un estimador insesgado del efecto. La distribución de los estimadores sobre todas las asignaciones posibles, llamada **distribución de aleatorización**, sirve de base para la inferencia.

:::nota[Qué significa cada símbolo]
- $N$: número de unidades experimentales; $t$: número de tratamientos.
- $n_j$: unidades asignadas al tratamiento $j$, con $\sum_j n_j = N$.
- $\binom{N}{n_1, \dots, n_t}$: coeficiente multinomial, el número de asignaciones posibles.
- $f_i$: característica de la unidad $i$ que influye en la respuesta.
- $\bar{f}_j$: promedio de esa característica entre las unidades del tratamiento $j$; $\bar{F}$: promedio en todas las unidades.
:::

## Cómo usar la visualización

El tono de cada parcela indica su fertilidad, que aumenta de izquierda a derecha; las letras indican el tratamiento sorteado. Al reproducir se asignan los tratamientos y se calcula la diferencia de medias. Después el sorteo se repite: el histograma muestra la distribución de aleatorización. La línea negra es la asignación sistemática, siempre la misma: la mitad izquierda sin bioestimulante y la derecha con él.

Experimentos sugeridos:

- Observa que la asignación sistemática da siempre la misma estimación, muy por encima del efecto real de 0.5 kg.
- Cambia el diseño a la asignación sistemática para ver el patrón fijo en la rejilla.
- Pon el efecto real en 0: la asignación aleatoria se centra en 0 y la sistemática sigue mostrando una "ventaja" que solo viene de la fertilidad.

## Ejemplo

Hay 8 parcelas y se quieren 4 con bioestimulante.

1. Asignaciones posibles: $\binom{8}{4} = 70$, todas con probabilidad $1/70$.
2. Se numeran las parcelas del 1 al 8 y se obtiene una permutación aleatoria, por ejemplo 6, 2, 8, 3, 1, 7, 4, 5.
3. Las primeras cuatro (6, 2, 8 y 3) reciben el bioestimulante; las demás son control.
4. Si la fertilidad aumenta con el número de parcela, la asignación sistemática "1 a 4 control, 5 a 8 tratamiento" da al bioestimulante las cuatro mejores parcelas. Con el sorteo, la suma de los números de las parcelas tratadas tiene valor esperado $4 \cdot 4.5 = 18$, el mismo que las de control.

:::figura[Un solo sorteo de 16 parcelas con bioestimulante entre 32: las letras quedan mezcladas en todo el gradiente de fertilidad.]{componente="FieldExperiment"}
```yaml
diseno: dca
filas: 4
columnas: 8
tratamientos:
  - nombre: Sin bioestimulante
    efecto: 0
  - nombre: Bioestimulante
    efecto: 0.5
gradiente:
  filas: 0.3
  columnas: 2
ruido: 0.3
base: 6
variable: Rendimiento de jitomate
unidad: kg por planta
nombreUnidad: Parcela
nombreColumna: Parcela
repeticiones: 1
```
:::

## Propiedades

- **Insesgamiento por diseño:** el promedio de la diferencia de medias sobre todas las asignaciones es el efecto real, sin suponer nada sobre cómo están distribuidas las fertilidades.
- **Protege contra variables no medidas**, que ningún ajuste posterior podría corregir.
- **Justifica la inferencia:** la distribución de aleatorización permite calcular qué tan raro es el resultado observado si el tratamiento no tuviera efecto.
- **No garantiza equilibrio en cada experimento:** un sorteo particular puede quedar desbalanceado; el bloqueo reduce ese riesgo.

:::figura[Propiedad sin gradiente: en un campo uniforme, la asignación sistemática no tendría sesgo, pero no hay manera de saber de antemano que el campo es uniforme. El histograma aleatorio y la línea sistemática coinciden alrededor del efecto real.]{componente="FieldExperiment"}
```yaml
diseno: dca
comparar: sistematico
filas: 4
columnas: 8
tratamientos:
  - nombre: Sin bioestimulante
    efecto: 0
  - nombre: Bioestimulante
    efecto: 0.5
gradiente:
  filas: 0
  columnas: 0
ruido: 0.3
base: 6
variable: Rendimiento de jitomate
unidad: kg por planta
nombreUnidad: Parcela
repeticiones: 300
```
:::

## Errores comunes

- **"Aleatorizar" eligiendo a mano** las unidades que parecen representativas. Las personas, aun sin querer, siguen patrones.
- **Asignar por orden de llegada o por días alternos.** Si el orden se relaciona con la respuesta (los primeros pacientes suelen ser los más graves), el sesgo regresa.
- **Dejar que las unidades elijan su tratamiento.** Eso convierte el experimento en un estudio observacional, con todos sus confusores.

:::figura[Error de dejar elegir el tratamiento: los empleados que se inscriben a un curso de liderazgo ya tenían mejores evaluaciones. Sin sorteo, el curso parece mucho más útil de lo que es.]{componente="TrialSimulator"}
```yaml
modo: observacional
diseno: observacional
n: 300
efecto: 1
confusor:
  nombre: Motivación previa
  efectoRespuesta: 3
  efectoTratamiento: 1.5
ruido: 2
base: 70
tratamiento: Tomaron el curso
control: No lo tomaron
variable: Evaluación de desempeño
repeticiones: 300
```
:::

## Conexiones

La aleatorización es la herramienta que distingue un [[estudios-observacionales-vs-experimentales|experimento]] de una observación y permite comparar un [[tratamiento-y-grupo-de-control|tratamiento con su control]]. Matemáticamente es una [[permutaciones|permutación]] aleatoria de las unidades, y es la contraparte experimental del [[muestreo-aleatorio-simple]]: uno sortea quién se observa, la otra sortea quién recibe qué. Se combina con la replicación y el bloqueo en todos los diseños clásicos.

## Formulario

:::formula[Probabilidad de cada asignación]
$$
P(\text{asignación } a) = \frac{n_1!\cdots n_t!}{N!}
$$

- $P(\cdot)$: probabilidad; $a$: una asignación concreta de tratamientos a unidades.
- $N$: unidades experimentales; $n_j$: unidades del tratamiento $j$; $t$: número de tratamientos.
- $n!$: factorial de $n$; el cociente es uno entre el número de asignaciones posibles.
:::

:::formula[Equilibrio esperado]
$$
\mathbb{E}[\bar{f}_j] = \bar{F}
$$

- $\mathbb{E}[\cdot]$: esperanza sobre todos los sorteos posibles.
- $f_i$: característica de la unidad $i$; $\bar{f}_j$: su media en el tratamiento $j$; $\bar{F}$: su media global.
:::

:::formula[Probabilidad de recibir cada tratamiento]
$$
P(\text{la unidad } i \text{ recibe } j) = \frac{n_j}{N}
$$

- $P(\cdot)$: probabilidad sobre el sorteo; $i$: una unidad; $j$: un tratamiento.
- $n_j$: unidades asignadas al tratamiento $j$; $N$: total de unidades.
- La probabilidad es igual para todas las unidades, cualesquiera que sean sus características.
:::
