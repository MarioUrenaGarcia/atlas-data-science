---
id: particion-por-grupos
titulo: Partición por grupos
titulo_en: Group split
alias:
  - group k-fold
  - partición por entidad
  - validación por grupos
  - leave one group out
modulo: 12
submodulo: '12.4'
orden: 8
nivel: intermedio
prerrequisitos:
  - particion-en-entrenamiento-validacion-y-prueba
etiquetas:
  - partición
  - validación
  - fuga
  - datos agrupados
resumen: >
  Cuando varias filas pertenecen a la misma entidad (paciente, cliente, máquina), la partición por grupos asigna
  todas las filas de cada entidad a un solo lado, para evaluar el modelo con entidades que nunca vio.
formula: 'g(i) = g(j) \implies s(i) = s(j)'
visualizacion:
  componente: DatasetProblemsViz
  parametros:
    modo: particion
    tipo: grupos
    semilla: 6
referencias:
  - clave: james-isl
  - clave: hastie-esl
publicado: true
---

## Intuición

Un hospital quiere predecir si un paciente con diabetes tendrá la glucosa descontrolada en su próxima consulta. Tiene 15 pacientes con 4 consultas cada uno, 60 filas en total. Cada paciente tiene su propia tendencia: unos casi siempre están descontrolados y otros casi nunca.

Si las 60 filas se reparten al azar entre entrenamiento y prueba, casi todos los pacientes de prueba tienen otras consultas en el entrenamiento. Un modelo que solo aprende "este paciente suele estar descontrolado" acierta mucho en la prueba sin saber nada de diabetes; simplemente reconoce a la persona. Cuando llegue un paciente nuevo, ese conocimiento no sirve.

La **partición por grupos** reparte pacientes, no filas: las cuatro consultas de cada paciente van juntas a entrenamiento o a prueba. Así, la prueba responde la pregunta que importa, cómo le irá al modelo con pacientes que nunca vio. Lo mismo ocurre con fotos de una misma persona, transacciones de un mismo cliente o lecturas de una misma máquina.

## Definición

:::definicion[Partición por grupos]
Sea $g(i)$ el grupo (entidad) de la observación $i$ y $s(i) \in \{\text{entrenamiento}, \text{prueba}\}$ el conjunto al que se asigna. Una partición es **por grupos** si

$$
g(i) = g(j) \implies s(i) = s(j),
$$

es decir, si se permutan al azar los grupos, no las filas, y cada grupo se asigna completo a un conjunto. En validación cruzada por grupos, cada pliegue contiene grupos completos.
:::

:::nota[Qué significa cada símbolo]
- $i$, $j$: índices de dos observaciones (filas).
- $g(i)$: grupo o entidad a la que pertenece la fila $i$, por ejemplo el paciente.
- $s(i)$: conjunto asignado a la fila $i$.
- $\implies$: "implica".
:::

## Cómo usar la visualización

Hay dos rejillas, una por partición. En cada una, cada renglón es un paciente y cada cuadro, una consulta, coloreada según el paciente; las consultas que van a prueba llevan una P. Al reproducir, las consultas se van asignando en ambas rejillas a la vez: en la primera al azar por filas y en la segunda por paciente. El modelo de la visualización solo memoriza: predice para cada consulta de prueba el resultado más frecuente del mismo paciente en el entrenamiento, y si el paciente no está, el más frecuente en general. Las lecturas cuentan los pacientes que quedan en ambos lados y comparan la exactitud estimada con cada partición.

Experimentos sugeridos: cambiar la semilla varias veces y comparar las dos exactitudes; observar que con la partición por paciente la exactitud ronda 0.5, la de adivinar.

## Ejemplo

Con 15 pacientes de 4 consultas y 16 consultas de prueba:

1. Al azar: las 16 consultas de prueba pertenecen a unos 11 pacientes, y casi todos ellos tienen otras consultas en el entrenamiento.
2. El memorizador acierta con esos pacientes porque sus consultas se parecen; la exactitud estimada es 0.875 en esta semilla.
3. Por grupos: se eligen 4 pacientes completos para prueba. Ninguno aparece en el entrenamiento y el memorizador solo puede responder con el resultado más común; la exactitud cae a 0.313.
4. Promediando 400 semillas, el memorizador obtiene cerca de 0.77 con partición al azar y 0.49 por pacientes. La primera cifra es fuga; la segunda dice la verdad: no sabe nada de pacientes nuevos. Sin información del paciente, lo mejor que puede hacer es predecir siempre la clase más frecuente, con exactitud $\max(\pi, 1 - \pi)$, donde $\pi$ es la proporción de consultas con la glucosa descontrolada; aquí $\pi$ ronda 0.5.

:::figura[Con otra semilla la diferencia es extrema: 0.875 de exactitud con partición al azar y 0.063 por pacientes.]{componente="DatasetProblemsViz"}
```yaml
modo: particion
tipo: grupos
semilla: 7
```
:::

## Propiedades

- **Mide la generalización a entidades nuevas.** La partición al azar mide la generalización a consultas nuevas de entidades conocidas, que es otra pregunta.
- **Los tamaños de los conjuntos varían** si los grupos tienen tamaños distintos; se busca equilibrar el número de filas, no solo el de grupos.
- **Reduce el tamaño efectivo de la muestra.** Lo que cuenta es el número de grupos: 15 pacientes con 4 consultas dan menos información que 60 pacientes con una.

:::figura[Con solo 4 pacientes de prueba, la exactitud por pacientes depende mucho de cuáles tocaron: con esta semilla es 0.750, contra 0.313 en la visualización principal, y hasta supera a la del reparto al azar (0.625). No contradice la idea: con tan pocos pacientes de prueba cada estimación es muy variable, y en promedio sobre 400 semillas el reparto al azar da 0.77 y el de pacientes 0.49. Lo que cuenta es el número de pacientes, no el de consultas.]{componente="DatasetProblemsViz"}
```yaml
modo: particion
tipo: grupos
semilla: 11
```
:::

## Errores comunes

- **Partir por filas con datos repetidos por entidad.** Es una forma de [[fuga-de-datos]]: el modelo reconoce a la entidad y la evaluación sale optimista.
- **Elegir mal el grupo.** Si las consultas de un mismo hospital se parecen y el modelo se usará en hospitales nuevos, el grupo es el hospital, no el paciente.
- **Ignorar el tiempo dentro del grupo.** Si se predice el futuro de pacientes conocidos, la partición adecuada es temporal, no por grupos.

:::figura[Error de partir por filas: con esta semilla, 11 de 15 pacientes quedan en ambos lados y el memorizador obtiene 0.938, frente a 0.375 por pacientes.]{componente="DatasetProblemsViz"}
```yaml
modo: particion
tipo: grupos
semilla: 5
```
:::

## Conexiones

Es una variante de la [[particion-en-entrenamiento-validacion-y-prueba]] que evita la [[fuga-de-datos]] por entidades repetidas, y se combina con la [[particion-estratificada]] cuando además hay [[desbalance-de-clases]]. Las [[agregaciones-por-grupo]] calculadas con todos los datos son otra fuente de fuga en datos agrupados.

## Formulario

:::formula[Condición de partición por grupos]
$$
g(i) = g(j) \implies s(i) = s(j)
$$

- $g(i)$: grupo de la fila $i$; $s(i)$: conjunto al que se asigna.
:::

:::formula[Exactitud de adivinar sin información del grupo]
$$
\text{exactitud} \approx \max(\pi, 1 - \pi)
$$

- $\pi$: proporción de la clase positiva; adivinar la clase más frecuente acierta esa fracción.
:::
