---
id: particion-estratificada
titulo: Partición estratificada
titulo_en: Stratified split
alias:
  - muestreo estratificado de particiones
  - stratified k-fold
  - estratificación por clase
modulo: 12
submodulo: '12.4'
orden: 7
nivel: intermedio
prerrequisitos:
  - particion-en-entrenamiento-validacion-y-prueba
  - desbalance-de-clases
  - distribucion-hipergeometrica
etiquetas:
  - partición
  - validación
  - desbalance
  - estratificación
resumen: >
  La partición estratificada reparte las observaciones de cada clase por separado, de modo que entrenamiento,
  validación, prueba o cada pliegue conserven la proporción de clases del conjunto completo.
formula: 'n_{c,f} \in \left\{ \left\lfloor \tfrac{n_c}{K} \right\rfloor,\ \left\lceil \tfrac{n_c}{K} \right\rceil \right\}'
visualizacion:
  componente: DatasetProblemsViz
  parametros:
    modo: particion
    tipo: estratificada
referencias:
  - clave: james-isl
  - clave: hastie-esl
publicado: true
---

## Intuición

Un estudio tiene 60 pacientes, y solo 6 padecen una enfermedad rara. Para evaluar un modelo se dividen en cinco grupos (pliegues) de 12: cada pliegue sirve una vez como prueba mientras los otros cuatro entrenan. Si el reparto es al azar, nada impide que un pliegue quede sin un solo enfermo. Con ese pliegue de prueba, la sensibilidad ni siquiera se puede calcular, y el modelo entrenado con los otros cuatro pliegues ve más enfermos de lo normal.

La **partición estratificada** evita el problema repartiendo cada clase por su cuenta: primero se reparten los 6 enfermos entre los cinco pliegues, lo más parejo posible, y luego los 54 sanos. Así, cada pliegue tiene uno o dos enfermos y su proporción se parece a la del estudio completo. El efecto es mayor cuanto más rara es la clase y más pequeños son los conjuntos; con miles de casos de cada clase, el azar ya reparte casi en proporción.

## Definición

:::definicion[Partición estratificada]
Sea un conjunto con clases $c = 1, \dots, C$, y $n_c$ observaciones en la clase $c$. Una partición en $K$ partes es **estratificada** si las observaciones de cada clase se permutan y reparten por separado, de modo que el número de observaciones de la clase $c$ en la parte $f$ cumple

$$
n_{c,f} \in \left\{ \left\lfloor \tfrac{n_c}{K} \right\rfloor,\ \left\lceil \tfrac{n_c}{K} \right\rceil \right\}.
$$

En una partición completamente al azar, en cambio, $n_{c,f}$ sigue una distribución hipergeométrica: al extraer $m$ filas de $n$, de las cuales $n_c$ son de la clase $c$,

$$
P(n_{c,f} = 0) = \frac{\binom{n - n_c}{m}}{\binom{n}{m}}.
$$
:::

:::nota[Qué significa cada símbolo]
- $C$: número de clases.
- $n_c$: observaciones de la clase $c$; $n$: total de observaciones.
- $K$: número de partes o pliegues.
- $f$: índice de una parte, de 1 a $K$.
- $n_{c,f}$: observaciones de la clase $c$ que caen en la parte $f$.
- $\lfloor \cdot \rfloor$, $\lceil \cdot \rceil$: redondeo hacia abajo y hacia arriba.
- $m$: tamaño de una parte.
- $\binom{a}{b}$: número de formas de elegir $b$ elementos de $a$.
:::

## Cómo usar la visualización

Cada cuadro es un paciente; los de color intenso tienen la enfermedad. Al reproducir, los 60 pacientes se reparten en cinco pliegues de dos maneras: al azar y estratificada. Las barras cuentan los enfermos por pliegue en cada reparto y el encabezado compara con el valor esperado, $6/5 = 1.2$. Una lectura cuenta los pliegues sin enfermos.

Experimentos sugeridos: cambiar la semilla varias veces y contar cuántas veces el reparto al azar deja un pliegue vacío; comprobar que el estratificado siempre da 1 o 2 enfermos.

## Ejemplo

Con 60 pacientes, 6 enfermos y pliegues de $m = 12$:

1. Probabilidad de que un pliegue al azar quede sin enfermos: $\frac{\binom{54}{12}}{\binom{60}{12}} = \frac{\binom{48}{6}}{\binom{60}{6}} = \frac{12271512}{50063860} = 0.245$.
2. Número esperado de pliegues vacíos entre cinco: $5 \times 0.245 = 1.23$.
3. Por inclusión y exclusión, la probabilidad de que al menos un pliegue quede vacío es 0.86. Casi siempre ocurre.
4. Con estratificación: $\lfloor 6/5 \rfloor = 1$ y $\lceil 6/5 \rceil = 2$; cuatro pliegues reciben un enfermo y uno recibe dos. Ninguno queda vacío.

:::figura[Con esta semilla, el reparto al azar deja dos pliegues sin enfermos y los otros tres con dos cada uno; el estratificado da 1, 1, 1, 1 y 2.]{componente="DatasetProblemsViz"}
```yaml
modo: particion
tipo: estratificada
semilla: 20
```
:::

## Propiedades

- **Reduce la variabilidad entre pliegues.** Las métricas calculadas en cada pliegue se parecen más entre sí, porque todos tienen una mezcla de clases parecida.
- **No cambia el valor esperado de la estimación**, solo su dispersión.
- **El azar a veces acierta.** Con algunas semillas, el reparto al azar también queda parejo; la estratificación lo garantiza siempre.

:::figura[Reparto al azar afortunado: con esta semilla, el azar da 1, 1, 1, 2 y 1 enfermos, casi lo mismo que la estratificación.]{componente="DatasetProblemsViz"}
```yaml
modo: particion
tipo: estratificada
semilla: 9
```
:::

- **También se estratifica por otras variables.** En regresión se estratifica por intervalos de la respuesta; en estudios con sedes, por sede.

## Errores comunes

- **Creer que la estratificación corrige el desbalance.** Conserva la proporción de clases; no la cambia. El modelo sigue entrenándose con una clase rara.
- **Estratificar y olvidar los grupos.** Si hay varias filas por paciente, hay que respetar a la vez la clase y el grupo, como en la [[particion-por-grupos]].
- **Confiar en el azar con clases raras.** Con 6 casos en 5 pliegues, la probabilidad de que al menos un pliegue quede vacío es 0.86.

:::figura[Error de confiar en el azar: con esta semilla, un pliegue concentra 4 de los 6 enfermos y dos pliegues quedan vacíos.]{componente="DatasetProblemsViz"}
```yaml
modo: particion
tipo: estratificada
semilla: 17
```
:::

## Conexiones

Refina la [[particion-en-entrenamiento-validacion-y-prueba]] cuando hay [[desbalance-de-clases]]. El número de casos de una clase en un pliegue al azar sigue una [[distribucion-hipergeometrica]], que se calcula con el [[coeficiente-binomial]]. La idea de repartir por estratos es la misma que la del muestreo estratificado en encuestas.

## Formulario

:::formula[Casos por parte con estratificación]
$$
n_{c,f} \in \left\{ \left\lfloor \tfrac{n_c}{K} \right\rfloor,\ \left\lceil \tfrac{n_c}{K} \right\rceil \right\}
$$

- $n_{c,f}$: casos de la clase $c$ en la parte $f$.
- $n_c$: casos de la clase $c$; $K$: número de partes.
- $\lfloor \cdot \rfloor$, $\lceil \cdot \rceil$: redondeo hacia abajo y hacia arriba.
:::

:::formula[Probabilidad de una parte sin la clase, al azar]
$$
P(n_{c,f} = 0) = \frac{\binom{n - n_c}{m}}{\binom{n}{m}}
$$

- $n$: total de observaciones; $n_c$: observaciones de la clase $c$.
- $m$: tamaño de la parte.
- $\binom{a}{b}$: coeficiente binomial.
:::
